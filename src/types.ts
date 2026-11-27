import type { Auth, BetterAuthOptions } from 'better-auth'

export interface BetterAuthConfig {}

export type InferBetterAuthConfig<Options extends BetterAuthOptions> = { options: Options }

export type ResolvedBetterAuthOptions = BetterAuthConfig extends {
  options: infer Options extends BetterAuthOptions
}
  ? Options
  : BetterAuthOptions

export type BetterAuthInstance = BetterAuthConfig extends {
  options: infer Options extends BetterAuthOptions
}
  ? Auth<Options>
  : Auth

export type BetterAuthSessionData = BetterAuthInstance['$Infer']['Session']
