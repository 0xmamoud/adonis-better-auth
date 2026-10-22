import type { BetterAuthOptions } from 'better-auth'

export function defineConfig<Options extends BetterAuthOptions>(options: Options): Options {
  return options
}
