import app from '@adonisjs/core/services/app'
import type { BetterAuthInstance } from '../src/types.ts'

let auth: BetterAuthInstance

await app.booted(async () => {
  auth = await app.container.make('better_auth')
})

export { auth as default }
