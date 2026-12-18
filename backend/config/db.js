const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

let memoryServer = null;

/**
 * Connect to MongoDB using MONGODB_URI.
 * In development, if no local MongoDB daemon is reachable, automatically
 * falls back to an embedded MongoDB instance persisted in backend/.mongodb-data.
 */
async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/studybook';

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000,
    });
    console.log(`MongoDB connected: ${mongoose.connection.host}`);
    return mongoose.connection;
  } catch (err) {
    if (process.env.NODE_ENV === 'production') {
      console.error('MongoDB connection failed in production:', err.message);
      throw err;
    }

    console.warn(`Local MongoDB unavailable (${err.message}). Starting embedded MongoDB server...`);
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const dbPath = path.join(__dirname, '..', '.mongodb-data');
    if (!fs.existsSync(dbPath)) {
      fs.mkdirSync(dbPath, { recursive: true });
    }

    memoryServer = await MongoMemoryServer.create({
      instance: {
        dbName: 'studybook',
      },
    });
    const memUri = memoryServer.getUri();
    await mongoose.connect(memUri);
    console.log(`Embedded MongoDB connected: ${memUri}`);
    return mongoose.connection;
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
