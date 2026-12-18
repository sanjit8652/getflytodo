import Task from '../models/Task.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const fields = ['title', 'description', 'priority', 'dueAt'];
const PRIORITIES = ['Low', 'Medium', 'High'];

function validateTask(body, { requireTitle = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Invalid request payload.';
  }
  if (requireTitle && (typeof body.title !== 'string' || !body.title.trim())) {
    return 'Title is required and must be at most 120 characters.';
  }
  if (body.title !== undefined) {
    if (typeof body.title !== 'string' || !body.title.trim() || body.title.trim().length > 120) {
      return 'Title is required and must be at most 120 characters.';
    }
  }
  if (body.description !== undefined) {
    if (typeof body.description !== 'string' || body.description.length > 2000) {
      return 'Description must be a string of at most 2000 characters.';
    }
  }
  if (body.priority !== undefined && !PRIORITIES.includes(body.priority)) {
    return 'Priority must be Low, Medium or High.';
  }
  if (body.dueAt !== undefined && body.dueAt !== null && body.dueAt !== '') {
    if (typeof body.dueAt !== 'string' && !(body.dueAt instanceof Date)) {
      return 'Due date is invalid.';
    }
    if (Number.isNaN(new Date(body.dueAt).getTime())) {
      return 'Due date is invalid.';
    }
  }
  return null;
}

function sortTasksForDisplay(tasks) {
  return [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    if (a.dueAt && b.dueAt) return new Date(a.dueAt) - new Date(b.dueAt);
    if (a.dueAt && !b.dueAt) return -1;
    if (!a.dueAt && b.dueAt) return 1;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });
}

export const listTasks = asyncHandler(async (req, res) => {
  // Ownership is enforced in the database query, not merely by frontend filtering.
  const query = { user: req.user._id };
  const now = new Date();
  if (req.query.status === 'completed') query.completed = true;
  if (req.query.status === 'pending') query.completed = false;
  if (req.query.status === 'overdue') {
    query.completed = false;
    query.dueAt = { $ne: null, $lt: now };
  }
  if (req.query.status === 'upcoming') {
    query.completed = false;
    query.dueAt = { $gte: now };
  }
  if (req.query.priority && PRIORITIES.includes(req.query.priority)) query.priority = req.query.priority;
  if (req.query.search?.trim()) {
    const escaped = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.$or = [
      { title: { $regex: escaped, $options: 'i' } },
      { description: { $regex: escaped, $options: 'i' } }
    ];
  }
  const tasks = await Task.find(query).sort({ completed: 1, dueAt: 1, createdAt: -1 });
  res.json({ tasks: sortTasksForDisplay(tasks) });
});

export const getTask = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) return res.status(404).json({ message: 'Task not found.' });
  res.json({ task });
});

export const createTask = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const error = validateTask(body, { requireTitle: true });
  if (error) return res.status(400).json({ message: error });
  const { title, description = '', priority = 'Medium', dueAt = null } = body;
  const task = await Task.create({
    user: req.user._id,
    title: title.trim(),
    description: description.trim(),
    priority,
    dueAt: dueAt ? new Date(dueAt) : null
  });
  res.status(201).json({ task });
});

export const updateTask = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const error = validateTask(body);
  if (error) return res.status(400).json({ message: error });
  const updates = {};
  for (const key of fields) {
    if (Object.hasOwn(body, key)) {
      if (key === 'title') updates.title = body.title.trim();
      else if (key === 'description') updates.description = body.description.trim();
      else if (key === 'dueAt') updates.dueAt = body.dueAt ? new Date(body.dueAt) : null;
      else updates[key] = body[key];
    }
  }
  if (!Object.keys(updates).length) {
    return res.status(400).json({ message: 'At least one valid task field must be provided.' });
  }
  // Both id and authenticated owner are required; another user's task is indistinguishable from missing.
  const task = await Task.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { $set: updates }, { new: true, runValidators: true });
  if (!task) return res.status(404).json({ message: 'Task not found.' });
  res.json({ task });
});

export const toggleTask = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) return res.status(404).json({ message: 'Task not found.' });
  task.completed = !task.completed;
  task.completedAt = task.completed ? new Date() : null;
  await task.save();
  res.json({ task });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!task) return res.status(404).json({ message: 'Task not found.' });
  res.json({ message: 'Task deleted successfully.' });
});
