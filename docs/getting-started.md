# Getting started

## 1. Remove Adonis Auth

Both packages define `ctx.auth`. If your app uses `@adonisjs/auth`, uninstall it and remove its provider, middleware, config, and routes.

## 2. Install

```bash
npm install better-auth
node ace add adonis-better-auth
```

Pick a database and the sign-in methods. Then fill the database and OAuth credentials in `.env`.

OAuth callback URLs: `<BETTER_AUTH_URL>/api/auth/callback/google` and `<BETTER_AUTH_URL>/api/auth/callback/github`.

## 3. Create the tables

```bash
node ace better-auth:migrate
```

## 4. Sign up

```bash
curl -i http://localhost:3333/api/auth/sign-up/email \
  -H 'Content-Type: application/json' \
  -H 'Origin: http://localhost:3333' \
  -d '{"name":"Ada","email":"ada@example.com","password":"a-long-password"}'
```

From a frontend, use the [Better Auth client](https://better-auth.com/docs/concepts/client).

## 5. Protect a route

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

## 6. Add a plugin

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
