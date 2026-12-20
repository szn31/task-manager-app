const router = require('express').Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const protect = require('../middleware/auth');
const ctrl = require('../controllers/taskController');

const id = param('id').isMongoId().withMessage('Invalid task id.');
const fields = (required) => {
  const title = body('title');
  return [
    (required ? title.exists({ checkFalsy: false }).withMessage('Title is required.') : title.optional())
      .isString().withMessage('Title must be text.').bail()
      .trim().notEmpty().withMessage('Title is required.')
      .isLength({ max: 100 }).withMessage('Title must be 100 characters or fewer.'),
    body('description').optional({ nullable: true }).isString().withMessage('Description must be text.').bail()
      .isLength({ max: 1000 }).withMessage('Description must be 1000 characters or fewer.'),
    body('dueDate').optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage('Due date must be a valid date.'),
    body('isCompleted').optional().isBoolean({ strict: true }).withMessage('isCompleted must be true or false.'),
  ];
};

router.use(protect);
router.route('/').get(ctrl.list).post(fields(true), validate, ctrl.create);
router.route('/:id').get(id, validate, ctrl.getOne).put(id, fields(false), validate, ctrl.update).delete(id, validate, ctrl.remove);
router.patch('/:id/complete', id, body('isCompleted').optional().isBoolean({ strict: true }).withMessage('isCompleted must be true or false.'), validate, ctrl.setCompletion);

module.exports = router;
