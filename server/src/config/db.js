import os from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;
let connectionPromise = null;

export async function connectDatabase({ forceMemory = false } = {}) {
  if (mongoose.connection.readyState === 1) {
    return { mode: memoryServer ? 'memory' : 'external', uri: env.mongodbUri };
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  const shouldUseMemory = forceMemory || env.useInMemoryDb;

  connectionPromise = (async () => {
    let uri = env.mongodbUri;
    let mode = 'external';

    if (shouldUseMemory) {
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      const downloadDir =
        process.env.MONGOMS_DOWNLOAD_DIR ||
        path.join(os.homedir(), '.cache', 'trackline-mongodb-binaries');

      memoryServer = await MongoMemoryServer.create({
        instance: { dbName: 'trackline' },
        binary: {
          version: process.env.MONGOMS_VERSION || '5.0.28',
          downloadDir,
        },
      });
      uri = memoryServer.getUri();
      mode = 'memory';
    }

    mongoose.set('strictQuery', true);
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
    });

    return { mode, uri };
  })().catch((err) => {
    connectionPromise = null;
    throw err;
  });

  return connectionPromise;
}

export async function disconnectDatabase() {
  connectionPromise = null;
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
