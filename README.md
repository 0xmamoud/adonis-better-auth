# Adonis Better Auth

Better Auth integration for AdonisJS. The goal is to use Better Auth as the application's authentication system, replacing `@adonisjs/auth`.

The package handles the Better Auth routes and exposes the session as `ctx.auth`. Your application chooses the database adapter, table and column names, and migration workflow. A Lucid adapter and Lucid migration generation are outside the scope of V1.

## Configure an application

Requires AdonisJS 7 and Node.js 24 or later. Use this package in place of `@adonisjs/auth`; remove the previous auth provider and middleware registrations when migrating an existing application.

Install the package and Better Auth, then configure the application:

```sh
pnpm add adonis-better-auth better-auth
node ace configure adonis-better-auth
```

The configure command requires `@adonisjs/assembler`, normally installed as a development dependency in AdonisJS applications.

Choose PostgreSQL, MySQL, or SQLite, then select any combination of email/password, Google, and GitHub authentication. The command installs `pg` and `@types/pg` for PostgreSQL, or `mysql2` for MySQL. SQLite uses Node.js's built-in driver and stores its database in `tmp/db.sqlite3`.

The command creates `config/better_auth.ts` and `app/middleware/auth_middleware.ts`, registers the provider and middleware, and adds `/api/auth/*` to `start/routes.ts`. It adds environment variables and validation, preserving existing environment values. When `config/shield.ts` exists, it adds `/api/auth/*` to `csrf.exceptRoutes`, because Better Auth clients do not send the Shield CSRF token and Better Auth checks the request origin itself. Configuration files already present are skipped unless `--force` is passed.

Set the database credentials and any selected OAuth client credentials in `.env`. Register the OAuth callback URLs with the providers:

- Google: `<BETTER_AUTH_URL>/api/auth/callback/google`
- GitHub: `<BETTER_AUTH_URL>/api/auth/callback/github`

## Database and migrations

The generated configuration uses Better Auth's built-in Kysely adapter with a PostgreSQL, MySQL, or SQLite connection. These are setup presets, not a restriction on the `database` option. To use an existing adapter such as Prisma or Drizzle, replace that option in `config/better_auth.ts` with your adapter and keep the generated type declaration. The package passes your options to Better Auth without selecting an ORM from the Adonis application.

For SQLite, change `databasePath` in `config/better_auth.ts` to choose another location. The configuration creates the parent directory before opening the database. The default path is relative to the application root, so running the built application uses `build/tmp/db.sqlite3`. Use a persistent location outside the build directory to keep the database across deployments.

Your application is responsible for creating the tables and updating them when its Better Auth configuration or plugins change. Use your ORM's migration tools, or write migrations matching the Better Auth schema. Having Lucid installed does not create these tables automatically. See Better Auth's [database documentation](https://better-auth.com/docs/concepts/database) for schema generation and adapter-specific instructions.

For the generated SQL configuration, this optional helper applies Better Auth's schema directly to the database:

```sh
node ace better-auth:migrate
```

`better-auth:migrate` loads the Adonis configuration and calls Better Auth's migration API. It only supports the built-in Kysely adapter. It does not run Prisma, Drizzle, or Lucid migrations, create versioned migration files, or provide a rollback command. Run it again after changing the schema only if this is the migration workflow your application uses.

The provider closes the `pg` and `mysql2` pools passed directly as `database` when Adonis shuts down. Applications using an ORM client or a custom Kysely instance manage that client's lifecycle themselves.

## Protect routes and read the session

Protect application routes with the generated `middleware.auth()`. Unauthenticated requests receive a 401 response.

```ts
import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'

router.get('/me', ({ auth }) => auth.getUserOrFail()).use(middleware.auth())
```

The middleware loads the session before the route handler runs. You can then read `auth.user` and `auth.session`. For a route where signing in is optional, call `await auth.check()` before reading them; it returns `false` when no valid session exists. Session loading happens at most once per request, and refreshed session cookies are forwarded to the response.

The configured Better Auth instance is also available as `auth` from `adonis-better-auth/services/main` for server-side calls. Client applications use Better Auth's client against `/api/auth`; this package does not provide Edge or Inertia login screens.

## Development

Requires Node.js 24 or later and pnpm 12.14.0.

```sh
pnpm install
pnpm check
pnpm build
pnpm test
```

- `pnpm check` runs formatting, lint, and TypeScript checks through Vite+. Consumer type fixtures are checked separately after the build.
- `pnpm format` formats the repository.
- `pnpm build` builds the ESM package and TypeScript declarations in `build/`.
- `pnpm quick:test` runs Japa. Test files belong in `tests/**/*.spec.ts`.
- `pnpm test:types` compiles `tests/types/consumer.ts` against the built package. Run `pnpm build` first. CI runs this check after the build.
- `pnpm test` runs checks and Japa with c8 coverage.

The setup follows [AdonisJS's package starter kit](https://github.com/adonisjs/pkg-starter-kit) and the Vite+, SonarJS, and pnpm conventions from `adonis-auth-kit`.

GitHub Actions runs checks, builds, and tests on Node.js 24. The manual release workflow uses release-it and requires the `NPM_TOKEN` repository secret.
