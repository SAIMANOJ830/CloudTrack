class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error)
  let status = 500
  let message = 'An unexpected error occurred. Please try again.'
  if (error instanceof HttpError) {
    status = error.status
    message = error.message
  } else if (error.type === 'entity.parse.failed') {
    status = 400
    message = 'Invalid JSON body.'
  } else if (error.type === 'entity.too.large') {
    status = 413
    message = 'Request body is too large.'
  } else if (error.name === 'ValidationError' || error.name === 'CastError') {
    status = 400
    message = 'Check the incident fields and try again.'
  } else if (error.status >= 400 && error.status < 500) {
    status = error.status
    message = 'Invalid request.'
  } else if (/Mongo(Network|ServerSelection|NotConnected)/.test(error.name)) {
    status = 503
    message = 'Database unavailable. Please retry shortly.'
  }
  if (status >= 500) console.error('API request failed:', error.name)
  res.status(status).json({ message })
}

module.exports = { HttpError, errorHandler }
