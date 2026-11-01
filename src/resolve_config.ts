import { RuntimeException } from '@adonisjs/core/exceptions'
import type { ApplicationService } from '@adonisjs/core/types'
import type { ResolvedBetterAuthOptions } from './types.ts'

export function resolveConfig(app: ApplicationService) {
  const options = app.config.get<ResolvedBetterAuthOptions | undefined>('better_auth')
  if (!options) {
    throw new RuntimeException(
      'Missing Better Auth configuration. Make sure "config/better_auth.ts" exists and exports "defineConfig(...)"'
    )
  }
  return options
}
