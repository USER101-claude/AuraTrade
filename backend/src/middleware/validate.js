export function validate({ body, params, query }) {
  return (req, res, next) => {
    req.validated = {}

    if (params) {
      const result = params.safeParse(req.params)
      if (!result.success) {
        return res.status(400).json({
          error: 'Invalid route parameters',
          details: result.error.flatten().fieldErrors,
        })
      }
      req.validated.params = result.data
    }

    if (query) {
      const result = query.safeParse(req.query)
      if (!result.success) {
        return res.status(400).json({
          error: 'Invalid query parameters',
          details: result.error.flatten().fieldErrors,
        })
      }
      req.validated.query = result.data
    }

    if (body) {
      const result = body.safeParse(req.body)
      if (!result.success) {
        return res.status(400).json({
          error: 'Invalid request body',
          details: result.error.flatten().fieldErrors,
        })
      }
      req.validated.body = result.data
    }

    return next()
  }
}
