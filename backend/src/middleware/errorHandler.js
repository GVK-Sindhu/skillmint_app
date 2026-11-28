class AppError extends Error {
  constructor(message, statusCode = 400, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, req, res, _next) {
  const status = err.statusCode || (err.name === 'ValidationError' ? 400 : 500);
  const message =
    err.name === 'CastError'
      ? 'Invalid resource identifier.'
      : err.message || 'Internal server error.';

  if (process.env.NODE_ENV !== 'test') {
    console.error(`[Error ${status}]`, message);
  }

  res.status(status).json({
    success: false,
    message,
    ...(err.details ? { details: err.details } : {}),
  });
}

module.exports = { AppError, notFoundHandler, errorHandler };
