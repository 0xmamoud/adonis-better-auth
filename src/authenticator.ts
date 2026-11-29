import { Exception, RuntimeException } from '@adonisjs/core/exceptions'
import type { HttpContext } from '@adonisjs/core/http'
import { isAPIError } from 'better-auth/api'
import { fromNodeHeaders } from 'better-auth/node'
import { E_UNAUTHORIZED_ACCESS } from './errors.ts'
import type { BetterAuthInstance, BetterAuthSessionData } from './types.ts'

const apiErrorHeadersSymbol = Symbol.for('better-call:api-error-headers')

export class Authenticator {
  #ctx: HttpContext
  #auth: BetterAuthInstance
  #loading?: Promise<BetterAuthSessionData | null>
  #sessionData?: BetterAuthSessionData | null

  constructor(ctx: HttpContext, auth: BetterAuthInstance) {
    this.#ctx = ctx
    this.#auth = auth
  }

  get user(): BetterAuthSessionData['user'] | undefined {
    return this.#sessionData?.user
  }

  get session(): BetterAuthSessionData['session'] | undefined {
    return this.#sessionData?.session
  }

  get isAuthenticated() {
    return Boolean(this.#sessionData)
  }

  async check() {
    if (this.#loading === undefined) {
      this.#loading = this.#loadSession()
    }
    return Boolean(await this.#loading)
  }

  async authenticate(): Promise<BetterAuthSessionData['user']> {
    await this.check()
    return this.getUserOrFail()
  }

  getUserOrFail(): BetterAuthSessionData['user'] {
    if (this.#sessionData === undefined) {
      throw new RuntimeException(
        'Cannot access authenticated user. Please call "auth.authenticate" method first.'
      )
    }
    if (this.#sessionData === null) {
      throw new E_UNAUTHORIZED_ACCESS()
    }
    return this.#sessionData.user
  }

  async #loadSession() {
    const { headers, response } = await this.#auth.api
      .getSession({ headers: fromNodeHeaders(this.#ctx.request.headers()), returnHeaders: true })
      .catch((error: unknown) => this.#handleSessionError(error))
    // Better Auth returns no headers when a plugin hook, such as the API key plugin, resolves the session.
    if (headers) {
      this.#forwardCookies(headers)
    }
    this.#sessionData = response
    return response
  }

  #forwardCookies(headers: Headers) {
    const cookies = headers.getSetCookie()
    if (cookies.length) {
      this.#ctx.response.append('set-cookie', cookies)
    }
  }
  #handleSessionError(error: unknown): never {
    if (!isAPIError(error)) {
      throw error
    }
    const responseHeaders =
      apiErrorHeadersSymbol in error ? error[apiErrorHeadersSymbol] : undefined
    this.#forwardCookies(
      responseHeaders instanceof Headers ? responseHeaders : new Headers(error.headers)
    )
    throw new Exception(error.message, {
      status: error.statusCode,
      code: error.body?.code,
      cause: error,
    })
  }
}
