import mongoose from 'mongoose';

const DUPLICATE_KEY = 11000; // MongoDB's error code for a broken unique index

// Runs "change" in a transaction. When the record is already there, nothing has
// to be done: a double click or a repeated request has the same result as one.
export async function createOnce(change) {
  try {
    await mongoose.connection.transaction(change);
  } catch (err) {
    if (err.code !== DUPLICATE_KEY) {
      throw err;
    }
  }
}
