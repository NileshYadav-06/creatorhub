import { rm } from 'node:fs/promises';
import { after, before } from 'node:test';
import mongoose from 'mongoose';
import { env } from '../../src/config/env.js';
import { connectDatabase, disconnectDatabase } from '../../src/lib/database.js';

// Call this at the top of a test file that needs the database
export function useTestDatabase() {
  before(async () => {
    await connectDatabase();
    const { name } = mongoose.connection;
    if (!name.endsWith('_test')) {
      throw new Error(`Tests delete data, so they refuse to use the database "${name}"`);
    }
    // Empty the collections but keep their indexes
    await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany({})));
  });
  after(async () => {
    await disconnectDatabase();
    await rm(env.storageFolder, { recursive: true, force: true });
  });
}
