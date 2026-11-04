import type { ApplicationService } from '@adonisjs/core/types'
import { betterAuth } from 'better-auth'
import { resolveConfig } from '../src/resolve_config.ts'
import type { BetterAuthInstance } from '../src/types.ts'

declare module '@adonisjs/core/types' {
  interface ContainerBindings {
    better_auth: BetterAuthInstance
  }
}

export default class BetterAuthProvider {
  constructor(protected app: ApplicationService) {}

  register() {
    this.app.container.singleton('better_auth', () => betterAuth(resolveConfig(this.app)))
  }

  async shutdown() {
    const { database } = resolveConfig(this.app)
    if (database && 'end' in database) {
      await database.end()
    }
  }
}
