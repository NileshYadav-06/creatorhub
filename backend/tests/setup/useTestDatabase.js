import os from 'node:os';
import path from 'node:path';

// Loaded before every test file. Tests delete data, so they must
// never use the normal database, whatever .env says.
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL || 'mongodb://127.0.0.1:27017/creatorhub_test?replicaSet=rs0';

// Uploads of the tests go into a new folder, which tests/helpers/database.js deletes
process.env.STORAGE_FOLDER = path.join(os.tmpdir(), `creatorhub-test-${process.pid}`);

process.env.OFFLINE_DELAY_MS = '150';

// The fastest setting. Tests don't need passwords that are hard to crack.
process.env.BCRYPT_COST = '4';
