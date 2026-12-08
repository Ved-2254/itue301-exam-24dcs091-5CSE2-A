// Registered last. Turns every error into { success:false, message } and never leaks a stack trace.
const errorHandler = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message || 'Something went wrong';
  let errors;

  if (err.name === 'ValidationError') {
    // Mongoose schema validation: collect one message per invalid field.
    status = 400;
    errors = Object.values(err.errors).map((e) => e.message);
    message = errors.join(', ');
  } else if (err.code === 11000) {
    // Duplicate key on a unique index.
    status = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = field === 'email' ? 'Email already registered' : `Duplicate value for ${field}`;
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body is not valid JSON';
  } else if (status === 500) {
    console.error('[ERROR]', err);
    message = 'Internal server error';
  }

  res.status(status).json({ success: false, message, ...(errors && { errors }) });
};

module.exports = errorHandler;
