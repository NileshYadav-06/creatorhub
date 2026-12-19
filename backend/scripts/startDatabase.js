// Starts the local MongoDB, if it isn't running yet. "npm run dev" and
// "npm test" call this first. MongoDB keeps running until "npm run db:stop"
// or until the computer is turned off.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { env } from '../src/config/env.js';
import { connectDirectly, isLocalDatabase, localPort } from './localDatabase.js';

const START_TIMEOUT_MS = 60_000;
const folder = path.resolve(import.meta.dirname, '../../.mongodb');

function findMongod() {
  if (env.mongodPath) {
    return env.mongodPath;
  }
  const ownCopy = path.join(folder, 'server', process.platform === 'win32' ? 'mongod.exe' : 'mongod');
  return existsSync(ownCopy) ? ownCopy : 'mongod';
}

function startMongod() {
  const dataFolder = path.join(folder, 'data');
  mkdirSync(dataFolder, { recursive: true });

  const mongod = spawn(
    findMongod(),
    [
      ['--dbpath', dataFolder],
      ['--logpath', path.join(folder, 'mongod.log')],
      ['--port', localPort],
      // Only this computer can connect. That matters, because there is no password.
      ['--bind_ip', '127.0.0.1'],
      ['--replSet', 'rs0'],
      // MongoDB would otherwise use up to half of the memory
      ['--wiredTigerCacheSizeGB', '0.5'],
    ].flat(),
    { detached: true, stdio: 'ignore', windowsHide: true },
  );
  mongod.unref(); // this script may end while MongoDB keeps running

  return new Promise((resolve, reject) => {
    mongod.once('spawn', () => resolve(mongod));
    mongod.once('error', reject);
  });
}

async function waitUntil(check, mongod) {
  const deadline = Date.now() + START_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (mongod && mongod.exitCode !== null) {
      throw new Error(`MongoDB stopped right away. Look at ${path.join(folder, 'mongod.log')}`);
    }
    if (await check()) {
      return;
    }
    await wait(250);
  }
  throw new Error('MongoDB did not get ready in time');
}

async function tryToConnect() {
  return connectDirectly().catch(() => null);
}

async function main() {
  if (!isLocalDatabase) {
    console.log('DATABASE_URL is not on this computer, so there is nothing to start.');
    return;
  }

  let client = await tryToConnect();
  if (!client) {
    const mongod = await startMongod();
    await waitUntil(async () => (client = await tryToConnect()), mongod);
  }

  try {
    const admin = client.db('admin');
    const { setName, isWritablePrimary } = await admin.command({ hello: 1 });
    // The first start: make it a replica set with one member
    if (!setName) {
      const members = [{ _id: 0, host: `127.0.0.1:${localPort}` }];
      await admin.command({ replSetInitiate: { _id: 'rs0', members } });
    }
    if (!isWritablePrimary) {
      await waitUntil(async () => (await admin.command({ hello: 1 })).isWritablePrimary);
    }
  } finally {
    await client.close();
  }
  console.log(`MongoDB is running on 127.0.0.1:${localPort}`);
}

main().catch((err) => {
  if (err.code === 'ENOENT') {
    console.error('mongod was not found. See "MongoDB" in README.md.');
  } else {
    console.error(`MongoDB could not start: ${err.message}`);
  }
  process.exit(1);
});
