export default function errorHandler(err, req, res, next) { // eslint-disable-line
  const status = err.status || 500;
  // Only print stack traces during development (not in production or tests)
  if (process.env.NODE_ENV === 'development') {
    console.error(err && err.stack ? err.stack : err);
  }
  const body = {
    success: false,
    message: err.message || 'Internal server error'
  };
  if (err.errors) body.errors = err.errors;
  // Handle common Postgres unique constraint error text (drizzle returns driver errors)
  if (err.code === '23505' || (err.message && err.message.includes('duplicate key'))) {
    body.message = 'User with this email already exists';
    return res.status(409).json(body);
  }
  return res.status(status).json(body);
}
