const mongoose = require('mongoose');

let memoryServer = null;

/**
 * Connects to MongoDB using MONGO_URI. If unavailable and USE_IN_MEMORY_DB_FALLBACK=true
 * (development/test), transparently starts an in-memory MongoDB instance so the full
 * Mongoose persistence layer works out-of-the-box without external setup.
 */
async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/skillmint';
  const allowFallback =
    process.env.USE_IN_MEMORY_DB_FALLBACK === 'true' &&
    process.env.NODE_ENV !== 'production';

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 2500 });
    console.log(`[DB] Connected to MongoDB: ${uri}`);
    return { mode: 'mongodb', uri };
  } catch (err) {
    if (!allowFallback) {
      console.error('[DB] MongoDB connection failed:', err.message);
      throw err;
    }
    console.warn(`[DB] Local MongoDB unavailable (${err.message}). Starting mongodb-memory-server...`);
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const memUri = memoryServer.getUri();
    await mongoose.connect(memUri);
    console.log(`[DB] Connected to In-Memory MongoDB (${memUri})`);
    return { mode: 'memory', uri: memUri };
  }
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
