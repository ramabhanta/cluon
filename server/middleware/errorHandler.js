/**
 * @module middleware/errorHandler
 * Centralized Express 404 and safe error handler preventing stack/secret leakage.
 */

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route ${req.method} ${req.originalUrl} not found.`,
  });
}

export function errorHandler(err, _req, res, _next) {
  const status = Number(err?.status || err?.statusCode) || 500;
  if (status >= 500) {
    console.error('[Cluon Error]', err?.message || err);
  }
  const safeMessage =
    status < 500
      ? err?.message || 'Bad request.'
      : 'An internal server error occurred while processing the request.';

  res.status(status).json({ error: safeMessage });
}
