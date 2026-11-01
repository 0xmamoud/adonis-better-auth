# Adonis Better Auth

Better Auth integration for AdonisJS. The goal is to use Better Auth as the application's authentication system, replacing `@adonisjs/auth`.

The package handles the Better Auth routes and exposes the session as `ctx.auth`.

## Configure an application

After installing `adonis-better-auth` and its peer dependencies, run:

```sh
node ace configure adonis-better-auth
```

Choose PostgreSQL, MySQL, or SQLite, then select any combination of email/password, Google, and GitHub authentication. The command installs `pg` and `@types/pg` for PostgreSQL, or `mysql2` for MySQL. SQLite uses Node.js's built-in driver and stores its database in `tmp/db.sqlite3`.

The command creates `config/better_auth.ts` and `app/middleware/auth_middleware.ts`, registers the provider and middleware, and adds `/api/auth/*` to `start/routes.ts`. It adds environment variables and validation, preserving existing environment values. When `config/shield.ts` exists, it adds `/api/auth/*` to `csrf.exceptRoutes`, because Better Auth clients do not send the Shield CSRF token and Better Auth checks the request origin itself. Configuration files already present are skipped unless `--force` is passed.

Set the database credentials and any selected OAuth client credentials in `.env`. Register the OAuth callback URLs with the providers:

- Google: `<BETTER_AUTH_URL>/api/auth/callback/google`
- GitHub: `<BETTER_AUTH_URL>/api/auth/callback/github`

Create or update the Better Auth tables with:

```sh
node ace better-auth:migrate
```

Run it again after adding a Better Auth plugin that needs new tables or columns.

Protect application routes with the generated `middleware.auth()`. Unauthenticated requests receive a 401 response.

## Development

Requires Node.js 24 or later and pnpm 12.14.0.

```sh
pnpm install
pnpm check
pnpm build
pnpm test
```

- `pnpm check` runs formatting, lint, and TypeScript checks through Vite+.
- `pnpm format` formats the repository.
- `pnpm build` builds the ESM package and TypeScript declarations in `build/`.
- `pnpm quick:test` runs Japa. Test files belong in `tests/**/*.spec.ts`.
- `pnpm test` runs checks and Japa with c8 coverage.

The setup follows [AdonisJS's package starter kit](https://github.com/adonisjs/pkg-starter-kit) and the Vite+, SonarJS, and pnpm conventions from `adonis-auth-kit`.

GitHub Actions runs checks, builds, and tests on Node.js 24. The manual release workflow uses release-it and requires the `NPM_TOKEN` repository secret.
