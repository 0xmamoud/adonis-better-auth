import { Exception } from '@adonisjs/core/exceptions'
import type { HttpContext } from '@adonisjs/core/http'

export class E_UNAUTHORIZED_ACCESS extends Exception {
  static status = 401
  static code = 'E_UNAUTHORIZED_ACCESS'
  static message = 'Unauthorized access'

  handle(error: this, ctx: HttpContext) {
    if (ctx.request.accepts(['html', 'json']) === 'json') {
      ctx.response.status(error.status).send({ errors: [{ message: error.message }] })
      return
    }
    ctx.response.status(error.status).send(error.message)
  }
}
