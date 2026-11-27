import { randomBytes } from 'node:crypto'
import { access, appendFile } from 'node:fs/promises'
import { basename } from 'node:path'
import { parseEnv } from 'node:util'
import { EnvLoader } from '@adonisjs/core/env'
import type Configure from '@adonisjs/core/commands/configure'
import { stubsRoot } from './stubs/main.ts'

type Database = 'postgres' | 'mysql' | 'sqlite'
type AuthMethod = 'email_password' | 'google' | 'github'
type SetupChoices = { database: Database; authMethods: AuthMethod[] }
type Codemods = Awaited<ReturnType<Configure['createCodemods']>>
type Project = NonNullable<Awaited<ReturnType<Codemods['getTsMorphProject']>>>
type EnvironmentVariable = { value: string | number; validation: string }

export async function configure(command: Configure) {
  const codemods = await command.createCodemods()
  const project = await codemods.getTsMorphProject()
  if (!project) {
    throw new Error('Install @adonisjs/assembler before configuring adonis-better-auth')
  }

  const choices = await promptChoices(command)
  await installDriver(codemods, choices.database)
  if (choices.database === 'sqlite') {
    await codemods.createDirectory(command.app.relativePath(command.app.tmpPath()))
  }

  await codemods.makeUsingStub(stubsRoot, 'config/better_auth.stub', choices)
  await codemods.makeUsingStub(stubsRoot, 'middleware/auth.stub', {
    entity: command.app.generators.createEntity('auth'),
  })
  await configureEnvironment(command, codemods, choices)
  await codemods.updateRcFile((rcFile) => {
    rcFile.addProvider('adonis-better-auth/better_auth_provider')
    rcFile.addCommand('adonis-better-auth/commands')
  })
  await codemods.registerMiddleware('router', [
    { path: 'adonis-better-auth/initialize_auth_middleware' },
  ])
  await codemods.registerMiddleware('named', [
    { name: 'auth', path: '#middleware/auth_middleware' },
  ])
  await registerAuthRoute(project, command.app.startPath('routes.ts'))
  await excludeAuthRouteFromCsrf(command, project)

  if (choices.authMethods.some((method) => method !== 'email_password')) {
    command.logger.info('Set the selected OAuth client credentials in .env before starting the app')
  }
  command.logger.info(
    'Create the Better Auth tables using your migration workflow. For the generated SQL configuration, you can run "node ace better-auth:migrate"'
  )
}

async function promptChoices(command: Configure): Promise<SetupChoices> {
  const database = await command.prompt.choice<Database>('Select the database for Better Auth', [
    { name: 'postgres', message: 'PostgreSQL' },
    { name: 'mysql', message: 'MySQL' },
    { name: 'sqlite', message: 'SQLite' },
  ])
  const authMethods = await command.prompt.multiple<AuthMethod>(
    'Select the authentication methods to enable',
    [
      { name: 'email_password', message: 'Email and password' },
      { name: 'google', message: 'Google' },
      { name: 'github', message: 'GitHub' },
    ],
    {
      default: ['email_password'],
      validate: (methods) => methods.length > 0 || 'Select at least one authentication method',
    }
  )
  return { database, authMethods }
}

async function installDriver(codemods: Codemods, database: Database) {
  if (database === 'sqlite') {
    return
  }
  const packages =
    database === 'postgres'
      ? [
          { name: 'pg', isDevDependency: false },
          { name: '@types/pg', isDevDependency: true },
        ]
      : [{ name: 'mysql2', isDevDependency: false }]
  if (!(await codemods.installPackages(packages))) {
    throw new Error('Unable to install the Better Auth database driver')
  }
}

async function configureEnvironment(command: Configure, codemods: Codemods, choices: SetupChoices) {
  const variables: Record<string, EnvironmentVariable> = {
    BETTER_AUTH_SECRET: { value: '', validation: 'Env.schema.string()' },
    BETTER_AUTH_URL: {
      value: 'http://localhost:3333',
      validation: "Env.schema.string({ format: 'url', tld: false })",
    },
  }
  if (choices.database !== 'sqlite') {
    Object.assign(variables, {
      DB_HOST: { value: '127.0.0.1', validation: 'Env.schema.string()' },
      DB_PORT: {
        value: choices.database === 'postgres' ? 5432 : 3306,
        validation: 'Env.schema.number()',
      },
      DB_USER: {
        value: choices.database === 'postgres' ? 'postgres' : 'root',
        validation: 'Env.schema.string()',
      },
      DB_PASSWORD: { value: '', validation: 'Env.schema.string.optional()' },
      DB_DATABASE: { value: 'app', validation: 'Env.schema.string()' },
    })
  }
  for (const method of choices.authMethods) {
    if (method !== 'email_password') {
      variables[`${method.toUpperCase()}_CLIENT_ID`] = {
        value: '',
        validation: 'Env.schema.string()',
      }
      variables[`${method.toUpperCase()}_CLIENT_SECRET`] = {
        value: '',
        validation: 'Env.schema.string()',
      }
    }
  }

  await addMissingEnvironmentVariables(command, variables)
  await codemods.defineEnvValidations({
    variables: Object.fromEntries(
      Object.entries(variables).map(([name, variable]) => [name, variable.validation])
    ),
  })
}

async function addMissingEnvironmentVariables(
  command: Configure,
  variables: Record<string, EnvironmentVariable>
) {
  const files = await new EnvLoader(command.app.appRoot, true).load()
  for (const file of files) {
    const fileName = basename(file.path)
    if (fileName !== '.env' && fileName !== '.env.example') {
      continue
    }
    const existing = parseEnv(file.contents)
    const additions = Object.entries(variables)
      .filter(([name]) => !Object.hasOwn(existing, name))
      .map(([name, variable]) => {
        const value =
          name === 'BETTER_AUTH_SECRET' && fileName === '.env'
            ? randomBytes(32).toString('hex')
            : variable.value
        return `${name}=${value}`
      })
    if (additions.length > 0) {
      const separator = file.contents.length > 0 && !file.contents.endsWith('\n') ? '\n' : ''
      await appendFile(file.path, `${separator}${additions.join('\n')}\n`)
      command.logger.action(`update ${fileName}`).succeeded()
    }
  }
}

async function registerAuthRoute(project: Project, routesPath: string) {
  const { Node, SyntaxKind } = await import('ts-morph')
  const routes = project.addSourceFileAtPath(routesPath)
  const routerImport = routes.getImportDeclaration('@adonisjs/core/services/router')
  const routerName = routerImport?.getDefaultImport()?.getText()
  if (!routerName) {
    throw new Error('start/routes.ts must import the AdonisJS router service')
  }

  let authImport = routes
    .getImportDeclarations()
    .find(
      (entry) => entry.getModuleSpecifierValue() === 'adonis-better-auth' && !entry.isTypeOnly()
    )
  if (!authImport) {
    authImport = routes.addImportDeclaration({
      moduleSpecifier: 'adonis-better-auth',
      namedImports: ['handleAuthRequest'],
    })
  }
  const handlerImport =
    authImport.getNamedImports().find((entry) => entry.getName() === 'handleAuthRequest') ??
    authImport.addNamedImport('handleAuthRequest')
  const handlerName = handlerImport.getAliasNode()?.getText() ?? handlerImport.getName()
  const existingRoute = routes.getDescendantsOfKind(SyntaxKind.CallExpression).find((call) => {
    const [path] = call.getArguments()
    return (
      call.getExpression().getText() === `${routerName}.any` &&
      path !== undefined &&
      Node.isStringLiteral(path) &&
      path.getLiteralValue() === '/api/auth/*'
    )
  })
  if (existingRoute) {
    if (existingRoute.getArguments()[1]?.getText() !== handlerName) {
      throw new Error('The /api/auth/* route already has a different handler in start/routes.ts')
    }
  } else {
    routes.addStatements(`${routerName}.any('/api/auth/*', ${handlerName})`)
  }
  await routes.save()
}

async function excludeAuthRouteFromCsrf(command: Configure, project: Project) {
  const shieldPath = command.app.configPath('shield.ts')
  const shieldInstalled = await access(shieldPath).then(
    () => true,
    () => false
  )
  if (!shieldInstalled) {
    return
  }

  const { Node, SyntaxKind } = await import('ts-morph')
  const shield = project.addSourceFileAtPath(shieldPath)
  const exceptRoutes = shield
    .getDescendantsOfKind(SyntaxKind.PropertyAssignment)
    .find((property) => property.getName() === 'exceptRoutes')
    ?.getInitializer()
  if (!Node.isArrayLiteralExpression(exceptRoutes)) {
    command.logger.warning(
      'Add "/api/auth/*" to csrf.exceptRoutes in config/shield.ts. Better Auth checks the request origin itself'
    )
    return
  }

  const alreadyExcluded = exceptRoutes
    .getElements()
    .some((route) => Node.isStringLiteral(route) && route.getLiteralValue() === '/api/auth/*')
  if (!alreadyExcluded) {
    exceptRoutes.addElement("'/api/auth/*'")
    await shield.save()
  }
}
