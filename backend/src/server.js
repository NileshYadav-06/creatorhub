import { createServer } from 'node:http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { addSearchWords } from './jobs/addSearchWords.js';
import { startMediaCleanup } from './jobs/mediaCleanup.js';
import { addMissingScores } from './lib/hotScore.js';
import { connectDatabase, disconnectDatabase } from './lib/database.js';
import { startSockets } from './sockets/index.js';

try {
  await connectDatabase();
  await addMissingScores();
  await addSearchWords();
} catch (err) {
  console.error(`The database is not available: ${err.message}`);
  console.error('Start it with "npm run db:start" in the backend folder.');
  process.exit(1);
}

const server = createServer(createApp());
const io = startSockets(server);
const stopMediaCleanup = startMediaCleanup();

server.on('error', (err) => {
  console.error(`The API could not start: ${err.message}`);
  process.exit(1);
});
server.listen(env.port, () => {
  console.log(`CreatorHub API running on http://localhost:${env.port}`);
});

// Finish running requests, then close everything in order
async function stop() {
  // Don't wait forever for a connection that never ends
  setTimeout(() => process.exit(1), 5000).unref();
  stopMediaCleanup();
  await io.close(); // also closes the HTTP server
  await disconnectDatabase();
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
