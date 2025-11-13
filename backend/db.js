// db.js - MongoDB connection helper with graceful fallback
const mongoose = require('mongoose');
require('dotenv').config();

let dbConnected = false;

async function connect(uri, opts = {}) {
  const mongoUri = uri || process.env.MONGO_URI;
  if (!mongoUri) {
    console.warn('[db] No MONGO_URI provided — running in no-db mode');
    return { connected: false };
  }

  const options = Object.assign({ useNewUrlParser: true, useUnifiedTopology: true, serverSelectionTimeoutMS: 5000 }, opts);

  try {
    await mongoose.connect(mongoUri, options);
    dbConnected = true;
    console.log('[db] Connected to MongoDB');
    return { connected: true };
  } catch (err) {
    console.error('[db] MongoDB connection failed:', err.message);
    // Do not throw — allow server to continue in no-db mode
    return { connected: false, error: err };
  }
}

function isConnected() {
  return dbConnected;
}

module.exports = { connect, isConnected };
