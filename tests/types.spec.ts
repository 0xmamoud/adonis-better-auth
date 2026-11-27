import { execFile } from 'node:child_process'
import { copyFile, mkdir, symlink } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { test } from '@japa/runner'
import ts from 'typescript'

const execFileAsync = promisify(execFile)

test('published ctx.auth types preserve configured user fields', async ({ assert, fs }) => {
  const packageRoot = new URL('package/', fs.baseUrl)
  await mkdir(packageRoot, { recursive: true })
  await copyFile(new URL('../package.json', import.meta.url), new URL('package.json', packageRoot))
  await symlink(
    fileURLToPath(new URL('../node_modules/', import.meta.url)),
    new URL('node_modules', packageRoot),
    'junction'
  )
  await execFileAsync(process.execPath, [
    fileURLToPath(import.meta.resolve('typescript/bin/tsc')),
    '--project',
    fileURLToPath(new URL('../tsconfig.build.json', import.meta.url)),
    '--outDir',
    fileURLToPath(new URL('build/', packageRoot)),
  ])

  await fs.createJson('app/package.json', { type: 'module' })
  await fs.create('app/consumer.ts', consumerSource)
  await fs.mkdir('app/node_modules')
  await symlink(
    fileURLToPath(packageRoot),
    new URL('app/node_modules/adonis-better-auth', fs.baseUrl),
    'junction'
  )
  await symlink(
    fileURLToPath(new URL('../node_modules/@adonisjs/', import.meta.url)),
    new URL('app/node_modules/@adonisjs', fs.baseUrl),
    'junction'
  )

  const program = ts.createProgram([fileURLToPath(new URL('app/consumer.ts', fs.baseUrl))], {
    module: ts.ModuleKind.NodeNext,
    target: ts.ScriptTarget.ESNext,
    strict: true,
    skipLibCheck: true,
    noEmit: true,
    types: [],
  })
  const diagnostics = ts.getPreEmitDiagnostics(program)
  assert.isEmpty(
    diagnostics,
    ts.formatDiagnostics(diagnostics, {
      getCanonicalFileName: (fileName) => fileName,
      getCurrentDirectory: () => fs.basePath,
      getNewLine: () => '\n',
    })
  )
}).timeout(10_000)

const consumerSource = `
import type { HttpContext } from '@adonisjs/core/http'
import { defineConfig } from 'adonis-better-auth'
import type { InferBetterAuthConfig } from 'adonis-better-auth/types'
import 'adonis-better-auth/initialize_auth_middleware'

const config = defineConfig({
  user: { additionalFields: { role: { type: 'string', required: true } } },
})

declare module 'adonis-better-auth/types' {
  interface BetterAuthConfig extends InferBetterAuthConfig<typeof config> {}
}

export async function readRoles(ctx: HttpContext) {
  const authenticatedRole: string = (await ctx.auth.authenticate()).role
  const requiredRole: string = ctx.auth.getUserOrFail().role
  const optionalRole: string | undefined = ctx.auth.user?.role
  return { authenticatedRole, requiredRole, optionalRole }
}
`
