import type { HttpContext } from '@adonisjs/core/http'
import { defineConfig } from 'adonis-better-auth'
import type { InferBetterAuthConfig } from 'adonis-better-auth/types'
import 'adonis-better-auth/initialize_auth_middleware'

const config = defineConfig({
  user: { additionalFields: { role: { type: 'string', required: true } } },
})

declare module 'adonis-better-auth/types' {
  interface BetterAuthConfig extends InferBetterAuthConfig<typeof config> {}
}

export async function readRoles(ctx: HttpContext) {
  const authenticatedRole: string = (await ctx.auth.authenticate()).role
  const requiredRole: string = ctx.auth.getUserOrFail().role
  const optionalRole: string | undefined = ctx.auth.user?.role
  return { authenticatedRole, requiredRole, optionalRole }
}
