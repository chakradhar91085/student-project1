const jwt = require('jsonwebtoken');
const User = require('../models/User');
const db = require('../db');

module.exports = async function auth(req, res, next) {
  // If DB is not connected, indicate service unavailable for auth-protected routes
  if (!db.isConnected()) return res.status(503).json({ message: 'DB not available' });

  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ message: 'Missing authorization header' });
  const token = header.replace('Bearer ', '');
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret');
    const user = await User.findById(payload.id).select('-password');
    if (!user) return res.status(401).json({ message: 'User not found' });
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};
