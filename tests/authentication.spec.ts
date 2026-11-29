import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { test } from '@japa/runner'
import type { TestContext } from '@japa/runner/core'
import { IgnitorFactory } from '@adonisjs/core/factories'
import type { BetterAuthOptions, BetterAuthPlugin } from 'better-auth'
import { createAuthMiddleware } from 'better-auth/api'
import BetterAuthMigrate from '../commands/better_auth_migrate.ts'
import { defineConfig, handleAuthRequest } from '../index.ts'

const credentials = { name: 'Ada', email: 'ada@example.com', password: 'correct-horse-battery' }

const headerSessionPlugin = {
  id: 'header-session',
  hooks: {
    before: [
      {
        matcher: (hookContext) =>
          hookContext.path === '/get-session' && Boolean(hookContext.headers?.has('x-user-email')),
        handler: createAuthMiddleware(async (hookContext) => {
          const email = hookContext.headers?.get('x-user-email') ?? ''
          const found = await hookContext.context.internalAdapter.findUserByEmail(email)
          if (!found) {
            return null
          }
          const now = new Date()
          return {
            user: found.user,
            session: {
              id: 'header-session',
              token: 'header-session',
              userId: found.user.id,
              createdAt: now,
              updatedAt: now,
              expiresAt: new Date(now.getTime() + 60_000),
            },
          }
        }),
      },
    ],
  },
} satisfies BetterAuthPlugin

async function startApp({ cleanup }: TestContext, options: BetterAuthOptions = {}) {
  const httpServer = createServer()
  await new Promise<void>((resolve) => httpServer.listen(0, '127.0.0.1', resolve))
  const address = httpServer.address()
  if (!address || typeof address === 'string') {
    throw new Error('The test server must listen on a TCP port')
  }
  const baseUrl = `http://127.0.0.1:${address.port}`

  const config = defineConfig({
    baseURL: baseUrl,
    database: new DatabaseSync(':memory:'),
    secret: 'a-test-secret-that-is-long-enough-for-better-auth',
    emailAndPassword: { enabled: true },
    ...options,
  })

  const app = new IgnitorFactory()
    .withCoreConfig()
    .withCoreProviders()
    .merge({
      config: { better_auth: config },
      rcFileContents: {
        providers: [
          () => import('@adonisjs/core/providers/edge_provider'),
          () => import('../providers/better_auth_provider.ts'),
        ],
      },
    })
    .create(new URL('../', import.meta.url), { importer: (filePath) => import(filePath) })
    .createApp('web')
  await app.init()
  await app.boot()
  app.config.set('app.http.trustProxy', () => false)

  const ace = await app.container.make('ace')
  ace.ui.switchMode('raw')
  const migrate = await ace.create(BetterAuthMigrate, [])
  await migrate.exec()
  if (migrate.exitCode !== 0) {
    throw migrate.error
  }

  const router = await app.container.make('router')
  router.use([
    () => import('@adonisjs/core/bodyparser_middleware'),
    () => import('../src/middleware/initialize_auth_middleware.ts'),
  ])
  router.any('/api/auth/*', handleAuthRequest)
  router
    .get('/me', ({ auth }) => auth.getUserOrFail())
    .use(async ({ auth }, next) => {
      await auth.authenticate()
      return next()
    })
  router.get('/greeting', async ({ auth, view }) => {
    await auth.check()
    return view.renderRaw('Hello {{ auth.user.name }}')
  })

  const server = await app.container.make('server')
  server.errorHandler(() => import('./fixtures/exception_handler.ts'))
  await server.boot()
  httpServer.on('request', (request, response) => server.handle(request, response))
  cleanup(async () => {
    httpServer.close()
    await app.terminate()
  })

  return baseUrl
}

async function signUp(baseUrl: string, headers: Record<string, string> = {}) {
  return fetch(`${baseUrl}/api/auth/sign-up/email`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: baseUrl, ...headers },
    body: JSON.stringify(credentials),
  })
}

function cookieHeader(response: Response) {
  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(';')[0])
    .join('; ')
}

function fetchProfile(baseUrl: string, cookie?: string) {
  return fetch(`${baseUrl}/me`, {
    headers: { accept: 'application/json', ...(cookie ? { cookie } : {}) },
  })
}

test.group('Authentication', () => {
  test('signing up starts a session', async (context) => {
    const baseUrl = await startApp(context)

    const response = await signUp(baseUrl)

    context.assert.equal(response.status, 200)
    context.assert.match(cookieHeader(response), /better-auth\.session_token=/)
  })

  test('a protected route returns the user of the session cookie', async (context) => {
    const baseUrl = await startApp(context)
    const cookie = cookieHeader(await signUp(baseUrl))

    const response = await fetchProfile(baseUrl, cookie)

    context.assert.equal(response.status, 200)
    context.assert.containsSubset(await response.json(), {
      name: credentials.name,
      email: credentials.email,
    })
  })

  test('a protected route rejects a request without a session cookie', async (context) => {
    const baseUrl = await startApp(context)

    const response = await fetchProfile(baseUrl)

    context.assert.equal(response.status, 401)
  })

  test('a protected route rejects the session cookie after sign-out', async (context) => {
    const baseUrl = await startApp(context)
    const cookie = cookieHeader(await signUp(baseUrl))

    const signOut = await fetch(`${baseUrl}/api/auth/sign-out`, {
      method: 'POST',
      headers: { cookie, origin: baseUrl },
    })
    const response = await fetchProfile(baseUrl, cookie)

    context.assert.equal(signOut.status, 200)
    context.assert.equal(response.status, 401)
  })

  test('a session records the client IP rather than a spoofed forwarded header', async (context) => {
    const baseUrl = await startApp(context)
    const cookie = cookieHeader(await signUp(baseUrl, { 'x-forwarded-for': '203.0.113.7' }))

    const response = await fetch(`${baseUrl}/api/auth/get-session`, { headers: { cookie } })

    context.assert.containsSubset(await response.json(), { session: { ipAddress: '127.0.0.1' } })
  })

  test('a protected route preserves the status and cookie deletions of a Better Auth error', async (context) => {
    const baseUrl = await startApp(context, {
      session: { updateAge: 0 },
      databaseHooks: { session: { update: { before: async () => false } } },
    })
    const cookie = cookieHeader(await signUp(baseUrl))

    const response = await fetchProfile(baseUrl, cookie)

    context.assert.equal(response.status, 401)
    const sessionCookie = response.headers
      .getSetCookie()
      .find((value) => value.startsWith('better-auth.session_token='))
    context.assert.match(sessionCookie ?? '', /^better-auth\.session_token=;.*Max-Age=0(?:;|$)/)
  })

  test('a template reads the user of the session cookie', async (context) => {
    const baseUrl = await startApp(context)
    const cookie = cookieHeader(await signUp(baseUrl))

    const response = await fetch(`${baseUrl}/greeting`, { headers: { cookie } })

    context.assert.equal(await response.text(), `Hello ${credentials.name}`)
  })

  test('a protected route accepts a session resolved by a plugin hook', async (context) => {
    const baseUrl = await startApp(context, { plugins: [headerSessionPlugin] })
    await signUp(baseUrl)

    const response = await fetch(`${baseUrl}/me`, {
      headers: { accept: 'application/json', 'x-user-email': credentials.email },
    })

    context.assert.equal(response.status, 200)
    context.assert.containsSubset(await response.json(), { email: credentials.email })
  })
})
