// server.js - entrypoint for the backend API
// Simple Express server with MongoDB (Mongoose) connection and basic routes

const express = require('express');
const cors = require('cors');
require('dotenv').config();

const db = require('./db');
const authRoutes = require('./routes/auth');
const courseRoutes = require('./routes/courses');

const app = express();

// Middleware
app.use(cors());
app.use(express.json()); // parse JSON bodies

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);

// Basic health check and DB status
app.get('/api/ping', (req, res) => res.json({ ok: true, message: 'pong' }));
app.get('/health', (req, res) => res.json({ server: 'ok', db: db.isConnected() ? 'connected' : 'disconnected' }));

// Start server after attempting DB connection (but don't crash if DB fails)
const PORT = process.env.PORT || 5000;

(async () => {
  // attempt to connect (reads MONGO_URI from env)
  const result = await db.connect();
  if (!result.connected) {
    console.warn('[server] Running in no-db mode. DB-dependent features will be disabled.');
  }

  app.listen(PORT, () => console.log(`Server running on port ${PORT} (db=${db.isConnected() ? 'connected' : 'disconnected'})`));
})();
