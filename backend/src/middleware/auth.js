const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');

// Verifies "Authorization: Bearer <token>" and attaches req.user.
module.exports = async function protect(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      return res.status(401).json({ message: 'Authentication required. Please log in.', code: 'NO_TOKEN' });
    }

    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ message: 'Your session has expired. Please log in again.', code: 'TOKEN_EXPIRED' });
      }
      return res.status(401).json({ message: 'Invalid authentication token.', code: 'TOKEN_INVALID' });
    }

    const user = await User.findById(payload.id);
    if (!user) {
      return res.status(401).json({ message: 'The account for this token no longer exists.', code: 'USER_NOT_FOUND' });
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};
