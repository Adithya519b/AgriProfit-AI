const mongoose = require('mongoose');
const env = require('./env');

let memoryNote = null;

async function connectDatabase() {
  if (!env.mongodbUri) {
    memoryNote = 'MONGODB_URI not set. Running without database connection (health check still available).';
    console.warn(`[db] ${memoryNote}`);
    return { connected: false, mode: 'not-configured' };
  }

  try {
    await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000, bufferCommands: false });
    console.log('[db] Connected to MongoDB');
    return { connected: true, mode: 'mongodb' };
  } catch (error) {
    memoryNote = `MongoDB connection failed: ${error.message}`;
    console.error(`[db] ${memoryNote}`);
    return { connected: false, mode: 'error', error: error.message };
  }
}

function getDatabaseStatus() {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  return {
    state: states[mongoose.connection.readyState] || 'unknown',
    readyState: mongoose.connection.readyState,
    configured: Boolean(env.mongodbUri),
    note: memoryNote,
  };
}

module.exports = { connectDatabase, getDatabaseStatus };
