// Paths the browser requests automatically that are not part of the API.
// Responding with 204 No Content avoids polluting error logs with noise.
const BROWSER_ASSET_PATHS = /^\/(favicon\.ico|robots\.txt|apple-touch-icon.*\.png|sitemap\.xml)$/i;

const errorHandler = (err, req, res, next) => {
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  res.status(statusCode);

  // Only log genuine server-side errors (5xx). 4xx are expected client misses.
  if (statusCode >= 500) {
    console.error(`[Error] ${err.message}`, err.stack);
  }

  res.json({
    message: process.env.NODE_ENV === "production" ? "Internal Server Error" : err.message,
    stack: process.env.NODE_ENV === "production" ? null : err.stack,
  });
};

const notFound = (req, res, next) => {
  // Silently swallow automatic browser asset requests — they are not API errors.
  if (BROWSER_ASSET_PATHS.test(req.path)) {
    return res.status(204).end();
  }

  const error = new Error(`Not Found - ${req.originalUrl}`);
  res.status(404);
  next(error);
};

module.exports = { errorHandler, notFound };
