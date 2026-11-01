import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import { getMigrations } from 'better-auth/db/migration'
import { resolveConfig } from '../src/resolve_config.ts'

export default class BetterAuthMigrate extends BaseCommand {
  static commandName = 'better-auth:migrate'
  static description = 'Create or update the Better Auth database tables'
  static options: CommandOptions = { startApp: true }

  async run() {
    const { runMigrations } = await getMigrations(resolveConfig(this.app))
    await runMigrations()
    this.logger.success('Better Auth tables are up to date')
  }
}
