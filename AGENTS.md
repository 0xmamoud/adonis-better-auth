# Adonis Better Auth

Adonis Better Auth integrates Better Auth with AdonisJS.

It replaces `@adonisjs/auth` as the application's authentication system rather than extending it.

## Development

- Use pnpm and Node.js 24 or later.
- Keep formatting, lint rules, and package build settings in `vite.config.ts`.
- Run `pnpm check`, `pnpm build`, and `pnpm test` to verify changes.
- Put package code in `src/`, service providers in `providers/`, and installation templates in `stubs/`.
- Export only implemented public APIs from `index.ts` and `package.json`.
- Use Japa for behavioral tests in `tests/**/*.spec.ts`. Agree on test scenarios before adding tests.
- Keep code, comments, documentation, and tests in English.

### code

- Preserve unrelated working-tree changes; never revert or delete user work unless explicitly asked.
- Do not weaken validation, add suppressions, or bypass git hooks to make checks pass unless explicitly asked.
- Do not commit or push unless explicitly asked.
- choose the simplest implementation that fully meets the current requirements. avoid speculative abstractions, configuration, and indirection.
- grow the system in layers. Start from the smallest version that works end to end, and add each new capability on top of a product that already works. Never trade a working product for unfinished complexity.
- Keep components modular and concerns clearly separated.
- Make architectural decisions for the long term. Do not accept a stopgap that only works for now and is meant to be replaced later.
- stop adding usless comments. if a comment explains what the code does, it is useless.
- If you discover a potential bug, event outside the current task's scope, stop immediately and report it to the user.
