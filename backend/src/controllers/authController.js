const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');

const signToken = (user) => jwt.sign({ id: user._id }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

exports.signup = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const user = await User.create({ name, email, password });
    res.status(201).json({ token: signToken(user), user });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Incorrect email or password.', code: 'BAD_CREDENTIALS' });
    }
    res.json({ token: signToken(user), user });
  } catch (err) {
    next(err);
  }
};

exports.me = (req, res) => res.json({ user: req.user });
