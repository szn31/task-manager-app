const Task = require('../models/Task');

const notFoundResponse = (res) => res.status(404).json({ message: 'Task not found.', code: 'TASK_NOT_FOUND' });
const pick = (body, keys) => keys.reduce((o, k) => (body[k] !== undefined ? { ...o, [k]: body[k] } : o), {});

exports.list = async (req, res, next) => {
  try {
    const tasks = await Task.find({ user: req.user._id }).sort({ isCompleted: 1, dueDate: 1, createdAt: -1 });
    res.json({ tasks });
  } catch (err) { next(err); }
};

exports.getOne = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) return notFoundResponse(res);
    res.json({ task });
  } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
  try {
    const data = pick(req.body, ['title', 'description', 'dueDate', 'isCompleted']);
    const task = await Task.create({ ...data, user: req.user._id });
    res.status(201).json({ task });
  } catch (err) { next(err); }
};

// PUT: edit title / description / dueDate (and optionally isCompleted)
exports.update = async (req, res, next) => {
  try {
    const data = pick(req.body, ['title', 'description', 'dueDate', 'isCompleted']);
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      data,
      { new: true, runValidators: true }
    );
    if (!task) return notFoundResponse(res);
    res.json({ task });
  } catch (err) { next(err); }
};

// PATCH: flip or set the completion flag
exports.setCompletion = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) return notFoundResponse(res);
    task.isCompleted = typeof req.body.isCompleted === 'boolean' ? req.body.isCompleted : !task.isCompleted;
    await task.save();
    res.json({ task });
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!task) return notFoundResponse(res);
    res.json({ message: 'Task deleted.', id: task._id });
  } catch (err) { next(err); }
};
