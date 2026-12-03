export default function errorHandler(error, _req, res, _next) {
  const status = Number.isInteger(error.statusCode) ? error.statusCode : 500;

  if (status === 500) {
    console.error(error);
  }

  res.status(status).json({
    error: status === 500 ? 'Something went wrong. Please try again.' : error.message,
  });
}
