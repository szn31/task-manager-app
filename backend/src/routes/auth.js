const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const protect = require('../middleware/auth');
const ctrl = require('../controllers/authController');

const email = body('email').trim().isEmail().withMessage('Enter a valid email address.').normalizeEmail();

router.post(
  '/signup',
  [
    body('name').trim().notEmpty().withMessage('Name is required.').isLength({ max: 60 }).withMessage('Name must be 60 characters or fewer.'),
    email,
    body('password')
      .isLength({ min: 8 }).withMessage('Password must be at least 8 characters.')
      .matches(/[A-Za-z]/).withMessage('Password must contain a letter.')
      .matches(/\d/).withMessage('Password must contain a number.'),
  ],
  validate,
  ctrl.signup
);

router.post('/login', [email, body('password').notEmpty().withMessage('Password is required.')], validate, ctrl.login);
router.get('/me', protect, ctrl.me);

module.exports = router;
