/// <reference types="@adonisjs/core/providers/edge_provider" />

import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import { Authenticator } from '../authenticator.ts'

export default class InitializeAuthMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    ctx.auth = new Authenticator(ctx, await ctx.containerResolver.make('better_auth'))
    if ('view' in ctx) {
      ctx.view.share({ auth: ctx.auth })
    }
    return next()
  }
}

declare module '@adonisjs/core/http' {
  interface HttpContext {
    auth: Authenticator
  }
}
