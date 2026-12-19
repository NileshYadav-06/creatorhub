// Reads settings from environment variables in one place,
// so the rest of the code never touches process.env directly.
import path from 'node:path';

const nodeEnv = process.env.NODE_ENV || 'development';

// Relative paths start here, no matter where the server was started
const backendFolder = path.resolve(import.meta.dirname, '../..');

function readPositiveNumber(name, defaultValue) {
  const value = Number(process.env[name] || defaultValue);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive whole number`);
  }
  return value;
}

// Browsers send an origin without a path or a slash at the end, for example
// "http://localhost:3100". Anything else would never match, so we stop early.
function readOrigin(name, defaultValue) {
  const value = process.env[name] || defaultValue;
  if (!URL.canParse(value) || new URL(value).origin !== value) {
    throw new Error(`${name} must look like http://localhost:3100, without a path or a slash at the end`);
  }
  return value;
}

export const env = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: readPositiveNumber('PORT', 4100),
  frontendOrigin: readOrigin('FRONTEND_ORIGIN', 'http://localhost:3100'),
  databaseUrl: process.env.DATABASE_URL || 'mongodb://127.0.0.1:27017/creatorhub?replicaSet=rs0',
  mongodPath: process.env.MONGOD_PATH || '',
  storageFolder: path.resolve(backendFolder, process.env.STORAGE_FOLDER || 'storage'),
  maxProfileImageMb: readPositiveNumber('MAX_PROFILE_IMAGE_MB', 4),
  maxPostImageMb: readPositiveNumber('MAX_POST_IMAGE_MB', 8),
  maxVideoMb: readPositiveNumber('MAX_VIDEO_MB', 60),
  offlineDelayMs: readPositiveNumber('OFFLINE_DELAY_MS', 10_000),
  bcryptCost: readPositiveNumber('BCRYPT_COST', 12),
};
