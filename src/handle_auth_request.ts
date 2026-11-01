import type { HttpContext } from '@adonisjs/core/http'
import { fromNodeHeaders } from 'better-auth/node'

export async function handleAuthRequest({ request, containerResolver }: HttpContext) {
  const auth = await containerResolver.make('better_auth')
  const headers = fromNodeHeaders(request.headers())
  // Better Auth trusts this header for rate limiting and session IPs. request.ip() honors trustProxy.
  headers.set('x-forwarded-for', request.ip())
  return auth.handler(
    new Request(request.completeUrl(true), {
      method: request.intended(),
      headers,
      body: request.raw(),
    })
  )
}
