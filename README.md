# Adonis Better Auth

[Better Auth](https://better-auth.com) for AdonisJS. Replaces `@adonisjs/auth`.

## Get started

Requires AdonisJS 7 and Node.js 24 or later.

```bash
npm install better-auth
node ace add adonis-better-auth
node ace better-auth:migrate
```

```ts
router.get('/me', ({ auth }) => auth.getUserOrFail()).use(middleware.auth())
```

## Documentation

- [Getting started](https://github.com/0xmamoud/adonis-better-auth/blob/main/docs/getting-started.md)
- [Reference](https://github.com/0xmamoud/adonis-better-auth/blob/main/docs/reference.md)

## License

MIT
