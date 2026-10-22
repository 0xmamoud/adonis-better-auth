import { RuntimeException } from '@adonisjs/core/exceptions'
import type { ApplicationService } from '@adonisjs/core/types'
import { betterAuth } from 'better-auth'
import type { BetterAuthInstance, ResolvedBetterAuthOptions } from '../src/types.ts'

declare module '@adonisjs/core/types' {
  interface ContainerBindings {
    better_auth: BetterAuthInstance
  }
}

export default class BetterAuthProvider {
  constructor(protected app: ApplicationService) {}

  register() {
    this.app.container.singleton('better_auth', () => {
      const options = this.app.config.get<ResolvedBetterAuthOptions | undefined>('better_auth')
      if (!options) {
        throw new RuntimeException(
          'Missing Better Auth configuration. Make sure "config/better_auth.ts" exists and exports "defineConfig(...)"'
        )
      }
      return betterAuth(options)
    })
  }
}
