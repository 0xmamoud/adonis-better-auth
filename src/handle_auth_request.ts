import type { HttpContext } from '@adonisjs/core/http'
import { fromNodeHeaders } from 'better-auth/node'

export async function handleAuthRequest({ request, containerResolver }: HttpContext) {
  const auth = await containerResolver.make('better_auth')
  return auth.handler(
    new Request(request.completeUrl(true), {
      method: request.intended(),
      headers: fromNodeHeaders(request.headers()),
      body: request.raw(),
    })
  )
}
