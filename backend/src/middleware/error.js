function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}`, code: 'NOT_FOUND' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Malformed JSON in request body.', code: 'BAD_JSON' });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: 'An account with this email already exists.', code: 'DUPLICATE', details: { email: 'Email already in use' } });
  }
  if (err.name === 'ValidationError') {
    const details = {};
    Object.values(err.errors).forEach((e) => { details[e.path] = e.message; });
    return res.status(400).json({ message: Object.values(details)[0], code: 'VALIDATION_ERROR', details });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid identifier.', code: 'BAD_ID' });
  }
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server.', code: 'SERVER_ERROR' });
}

module.exports = { notFound, errorHandler };
