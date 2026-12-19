// Stops the local MongoDB. The data stays.
import { connectDirectly, isLocalDatabase } from './localDatabase.js';

if (!isLocalDatabase) {
  console.log('DATABASE_URL is not on this computer, so nothing was stopped.');
  process.exit(0);
}

const client = await connectDirectly().catch(() => null);
if (!client) {
  console.log('MongoDB is not running.');
  process.exit(0);
}

try {
  await client.db('admin').command({ shutdown: 1, force: true });
} catch (err) {
  // MongoDB closes the connection while it stops, which looks like a network error
  if (!err.name.startsWith('MongoNetwork')) {
    throw err;
  }
}
await client.close();
console.log('MongoDB was stopped.');
