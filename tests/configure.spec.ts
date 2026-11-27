import { test } from '@japa/runner'
import { IgnitorFactory } from '@adonisjs/core/factories'
import Configure from '@adonisjs/core/commands/configure'
import { parseEnv } from 'node:util'

test('configure installs Better Auth in a fresh application', async ({ assert, fs, cleanup }) => {
  await fs.createJson('tsconfig.json', {})
  await fs.create('adonisrc.ts', 'export default defineConfig({})')
  await fs.create(
    'start/kernel.ts',
    [
      "import router from '@adonisjs/core/services/router'",
      "router.use([() => import('@adonisjs/core/bodyparser_middleware')])",
      'export const middleware = router.named({})',
    ].join('\n')
  )
  await fs.create(
    'start/env.ts',
    [
      "import { Env } from '@adonisjs/core/env'",
      "export default await Env.create(new URL('../', import.meta.url), {})",
    ].join('\n')
  )
  await fs.create('start/routes.ts', "import router from '@adonisjs/core/services/router'\n")
  await fs.create(
    'config/shield.ts',
    [
      "import { defineConfig } from '@adonisjs/shield'",
      'export default defineConfig({',
      '  csrf: { enabled: true, exceptRoutes: [] },',
      '})',
    ].join('\n')
  )
  await fs.create('.env', 'APP_NAME=example\n')
  await fs.create('.env.example', 'APP_NAME=example\n')

  const app = new IgnitorFactory()
    .withCoreConfig()
    .withCoreProviders()
    .create(fs.baseUrl, { importer: (filePath) => import(filePath) })
    .createApp('console')
  cleanup(() => app.terminate())
  await app.init()
  await app.boot()

  const ace = await app.container.make('ace')
  ace.ui.switchMode('raw')
  const command = await ace.create(Configure, [new URL('../index.ts', import.meta.url).href])
  command.prompt.trap('Select the database for Better Auth').chooseOption(2)
  command.prompt
    .trap('Select the authentication methods to enable')
    .replyWith(['email_password', 'google', 'github'])
  await command.exec()

  assert.equal(command.exitCode, 0)
  await assert.fileContains('config/better_auth.ts', [
    "import { DatabaseSync } from 'node:sqlite'",
    "const databasePath = app.tmpPath('db.sqlite3')",
    'await mkdir(dirname(databasePath), { recursive: true })',
    'database: new DatabaseSync(databasePath)',
    'emailAndPassword: { enabled: true }',
    "clientId: env.get('GOOGLE_CLIENT_ID')",
    "clientSecret: env.get('GOOGLE_CLIENT_SECRET')",
    "clientId: env.get('GITHUB_CLIENT_ID')",
    "clientSecret: env.get('GITHUB_CLIENT_SECRET')",
    'interface BetterAuthConfig extends InferBetterAuthConfig<typeof betterAuthConfig>',
  ])
  await assert.fileContains('app/middleware/auth_middleware.ts', [
    'export default class AuthMiddleware',
    'await ctx.auth.authenticate()',
    'return next()',
  ])
  await assert.fileContains('adonisrc.ts', [
    'adonis-better-auth/better_auth_provider',
    'adonis-better-auth/commands',
  ])
  await assert.fileContains('start/kernel.ts', [
    '@adonisjs/core/bodyparser_middleware',
    'adonis-better-auth/initialize_auth_middleware',
    "auth: () => import('#middleware/auth_middleware')",
  ])
  await assert.fileContains('start/routes.ts', [
    "import { handleAuthRequest } from 'adonis-better-auth'",
    "router.any('/api/auth/*', handleAuthRequest)",
  ])
  await assert.fileContains('config/shield.ts', "exceptRoutes: ['/api/auth/*']")
  await assert.fileContains('start/env.ts', [
    'BETTER_AUTH_SECRET: Env.schema.string()',
    "BETTER_AUTH_URL: Env.schema.string({ format: 'url', tld: false })",
    'GOOGLE_CLIENT_ID: Env.schema.string()',
    'GOOGLE_CLIENT_SECRET: Env.schema.string()',
    'GITHUB_CLIENT_ID: Env.schema.string()',
    'GITHUB_CLIENT_SECRET: Env.schema.string()',
  ])
  const env = parseEnv(await fs.contents('.env'))
  assert.equal(env.APP_NAME, 'example')
  assert.equal(env.BETTER_AUTH_URL, 'http://localhost:3333')
  assert.match(env.BETTER_AUTH_SECRET ?? '', /^[a-f0-9]{64}$/)
  assert.equal(env.GOOGLE_CLIENT_ID, '')
  assert.equal(env.GOOGLE_CLIENT_SECRET, '')
  assert.equal(env.GITHUB_CLIENT_ID, '')
  assert.equal(env.GITHUB_CLIENT_SECRET, '')
  assert.equal(parseEnv(await fs.contents('.env.example')).BETTER_AUTH_SECRET, '')
  assert.isTrue(await fs.exists('tmp'))
}).timeout(10_000)
