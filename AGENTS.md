# Adonis Better Auth

This package integrates Better Auth with AdonisJS. Better Auth will replace `@adonisjs/auth` as the application's authentication system.

The current scope is the package setup. Agree on integration requirements and architecture before implementing authentication behavior.

## Development

- Use pnpm and Node.js 24 or later.
- Keep formatting, lint rules, and package build settings in `vite.config.ts`.
- Run `pnpm check`, `pnpm build`, and `pnpm test` to verify changes.
- Put package code in `src/`, service providers in `providers/`, and installation templates in `stubs/`.
- Export only implemented public APIs from `index.ts` and `package.json`.
- Use Japa for behavioral tests in `tests/**/*.spec.ts`. Agree on test scenarios before adding tests.
- Keep code, comments, documentation, and tests in English.

## Code

- Preserve unrelated working-tree changes.
- Do not commit, push, open pull requests, or publish unless explicitly asked.
- Do not weaken validation, add suppressions, or bypass hooks to make checks pass.
- Choose the simplest implementation that meets the agreed requirements. Avoid speculative abstractions and configuration.
- Build working capabilities incrementally and keep responsibilities separate.
- Make architectural decisions for the long term instead of introducing temporary workarounds.
- Use explicit data flow and intention-revealing names. Keep orchestration separate from low-level details when that improves readability.
- Keep types strong. Do not use non-null assertions or casts to bypass the type checker.
- Add comments only when they explain a non-obvious reason or constraint.
