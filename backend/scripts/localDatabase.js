import mongoose from 'mongoose';
import { env } from '../src/config/env.js';

// Works for one address. Several (host1,host2) never belong to the local database.
const address = URL.canParse(env.databaseUrl) ? new URL(env.databaseUrl) : null;

export const isLocalDatabase = ['127.0.0.1', 'localhost'].includes(address?.hostname);
export const localPort = address?.port || '27017';

// directConnection talks to this one server, even before it is a replica set
export function connectDirectly() {
  const { MongoClient } = mongoose.mongo;
  return new MongoClient(`mongodb://127.0.0.1:${localPort}/?directConnection=true`, {
    serverSelectionTimeoutMS: 1000,
  }).connect();
}
