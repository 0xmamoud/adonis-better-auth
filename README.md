# Adonis Better Auth

Better Auth integration for AdonisJS. The goal is to use Better Auth as the application's authentication system, replacing `@adonisjs/auth`.

The repository currently contains the package setup. Authentication integration is not implemented yet.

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
- `pnpm test` runs checks and Japa with c8 coverage. There are no tests yet.

The setup follows [AdonisJS's package starter kit](https://github.com/adonisjs/pkg-starter-kit) and the Vite+, SonarJS, and pnpm conventions from `adonis-auth-kit`.

GitHub Actions runs checks, builds, and tests on Node.js 24. The manual release workflow uses release-it and requires the `NPM_TOKEN` repository secret.
