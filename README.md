# Adonis Better Auth

[Better Auth](https://better-auth.com) for AdonisJS. Replaces `@adonisjs/auth`.

Requires AdonisJS 7, Node.js 24 or later, and `better-auth` 1.7 or later.

## Get started

### 1. Remove Adonis Auth

Both packages define `ctx.auth`. If your app uses `@adonisjs/auth`, uninstall it and remove its provider, middleware, config, and routes.

### 2. Install

```bash
npm install better-auth
node ace add adonis-better-auth
```

Pick a database and the sign-in methods. Then fill the database and OAuth credentials in `.env`.

OAuth callback URLs: `<BETTER_AUTH_URL>/api/auth/callback/google` and `<BETTER_AUTH_URL>/api/auth/callback/github`.

### 3. Create the tables

```bash
node ace better-auth:migrate
```

### 4. Sign up

```bash
curl -i http://localhost:3333/api/auth/sign-up/email \
  -H 'Content-Type: application/json' \
  -H 'Origin: http://localhost:3333' \
  -d '{"name":"Ada","email":"ada@example.com","password":"a-long-password"}'
```

From a frontend, use the [Better Auth client](https://better-auth.com/docs/concepts/client).

### 5. Protect a route

```ts
import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'

router.get('/me', ({ auth }) => auth.getUserOrFail()).use(middleware.auth())
```

When signing in is optional:

```ts
router.get('/', async ({ auth }) => {
  await auth.check()
  return { hello: auth.user?.name ?? 'guest' }
})
```

### 6. Add a plugin

```ts
import { admin } from 'better-auth/plugins'

const betterAuthConfig = defineConfig({
  // ...
  plugins: [admin()],
})
```

```bash
node ace better-auth:migrate
```

The plugin's fields are typed on `ctx.auth`:

```ts
router
  .get('/admin', async ({ auth, response }) => {
    if (auth.getUserOrFail().role !== 'admin') {
      return response.forbidden()
    }
    return { ok: true }
  })
  .use(middleware.auth())
```

## Configure

`node ace add adonis-better-auth` (or `node ace configure adonis-better-auth`):

- installs the database driver: `pg` or `mysql2`. SQLite uses `node:sqlite`;
- creates `config/better_auth.ts` and `app/middleware/auth_middleware.ts`;
- registers the provider, the commands, and the middleware;
- adds `router.any('/api/auth/*', handleAuthRequest)` to `start/routes.ts`;
- excludes `/api/auth/*` from Shield CSRF;
- adds `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, and the database and OAuth variables to the env files.

Existing files are skipped unless you pass `--force`.

## Configuration

`config/better_auth.ts` takes every [Better Auth option](https://better-auth.com/docs/reference/options):

```ts
import env from '#start/env'
import { defineConfig } from 'adonis-better-auth'
import type { InferBetterAuthConfig } from 'adonis-better-auth/types'
import { Pool } from 'pg'

const betterAuthConfig = defineConfig({
  secret: env.get('BETTER_AUTH_SECRET'),
  baseURL: env.get('BETTER_AUTH_URL'),
  database: new Pool({
    host: env.get('DB_HOST'),
    port: env.get('DB_PORT'),
    user: env.get('DB_USER'),
    password: env.get('DB_PASSWORD'),
    database: env.get('DB_DATABASE'),
  }),
  emailAndPassword: { enabled: true },
})

export default betterAuthConfig

declare module 'adonis-better-auth/types' {
  interface BetterAuthConfig extends InferBetterAuthConfig<typeof betterAuthConfig> {}
}
```

Keep the `declare module` block: it types `ctx.auth` and the service with your plugins' fields.

### Custom session

Pass your options as the second argument of `customSession`, or the session loses your plugins' fields:

```ts
const options = defineConfig({
  // ...
  plugins: [admin()],
})

const betterAuthConfig = defineConfig({
  ...options,
  plugins: [
    ...options.plugins,
    customSession(
      async ({ user, session }) => ({ user: { ...user, plan: 'pro' }, session }),
      options
    ),
  ],
})
```

## Migrations

`node ace better-auth:migrate` creates missing tables and columns with Better Auth's Kysely adapter. No migration files, no rollback.

With another adapter (Prisma, Drizzle), use its migrations.

The SQLite database lives in `tmp/db.sqlite3`, so `build/tmp/db.sqlite3` after a build.

## ctx.auth

| Member            | Description                                                                         |
| ----------------- | ----------------------------------------------------------------------------------- |
| `check()`         | Loads the session. Returns `true` when there is one.                                |
| `authenticate()`  | Loads the session and returns the user. Throws `E_UNAUTHORIZED_ACCESS` without one. |
| `getUserOrFail()` | Returns the user. Throws `E_UNAUTHORIZED_ACCESS` without a session.                 |
| `user`            | The user, or `undefined`.                                                           |
| `session`         | The session, or `undefined`.                                                        |
| `isAuthenticated` | `true` once a session is loaded.                                                    |

The session is loaded once per request, from cookies or plugin credentials such as bearer tokens and API keys.

## Errors

- `E_UNAUTHORIZED_ACCESS`: 401. Exported as `errors.E_UNAUTHORIZED_ACCESS`.
- Better Auth errors keep their status. An invalid API key returns 403.

## Behind a proxy

Set `trustProxy` in `config/app.ts`. Otherwise Better Auth sees the proxy's IP for rate limiting and sessions.

## Server-side calls

```ts
import auth from 'adonis-better-auth/services/main'
import { fromNodeHeaders } from 'better-auth/node'

router.post('/users/:id/ban', async ({ params, request }) => {
  return auth.api.banUser({
    body: { userId: params.id },
    headers: fromNodeHeaders(request.headers()),
    asResponse: true,
  })
})
```

Use `asResponse: true`. Without it, a Better Auth error returns 500 instead of its status.

## License

MIT
