export function notFound(req, res, next) {
  const error = new Error(`接口不存在: ${req.originalUrl}`)
  error.status = 404
  next(error)
}

export function errorHandler(error, _req, res, _next) {
  const status = error.status || error.statusCode || 500
  if (status >= 500) {
    console.error('[server error]', error)
  }
  return res.status(status).json({
    success: false,
    message: status === 500 ? '服务器内部错误' : error.message,
    data: null
  })
}
