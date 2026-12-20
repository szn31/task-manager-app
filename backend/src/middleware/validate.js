const { validationResult } = require('express-validator');

// Turns express-validator results into a consistent 400 response.
module.exports = function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const details = {};
  result.array().forEach((e) => {
    if (!details[e.path]) details[e.path] = e.msg;
  });
  return res.status(400).json({
    message: Object.values(details)[0] || 'Validation failed.',
    code: 'VALIDATION_ERROR',
    details,
  });
};
