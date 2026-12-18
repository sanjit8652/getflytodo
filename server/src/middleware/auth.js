import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return res.status(401).json({ message: 'Authentication required.' });
  let decoded;
  try { decoded = jwt.verify(header.slice(7), process.env.JWT_SECRET); }
  catch { return res.status(401).json({ message: 'Session is invalid or expired. Please sign in again.' }); }
  if (!decoded?.sub) return res.status(401).json({ message: 'Session is invalid or expired. Please sign in again.' });
  let user = null;
  try { user = await User.findById(decoded.sub); }
  catch { return res.status(401).json({ message: 'Session is invalid or expired. Please sign in again.' }); }
  if (!user) return res.status(401).json({ message: 'Account no longer exists.' });
  req.user = user;
  next();
});
