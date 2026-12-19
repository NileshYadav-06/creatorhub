import assert from 'node:assert/strict';
import { test } from 'node:test';
import mongoose from 'mongoose';
import { Session } from '../src/models/Session.js';
import { User } from '../src/models/User.js';
import { useTestDatabase } from './helpers/database.js';

useTestDatabase();

function createUser(username) {
  return User.create({ email: `${username}@example.com`, username, displayName: username, passwordHash: 'x' });
}

test('a transaction saves everything or nothing', async () => {
  await assert.rejects(
    mongoose.connection.transaction(async () => {
      await createUser('first');
      await createUser('second');
      throw new Error('stop here');
    }),
    /stop here/,
  );
  assert.equal(await User.countDocuments({ username: ['first', 'second'] }), 0);

  await mongoose.connection.transaction(async () => {
    await createUser('first');
    await createUser('second');
  });
  assert.equal(await User.countDocuments({ username: ['first', 'second'] }), 2);
});

test('the database itself refuses duplicate usernames and emails', async () => {
  await createUser('only_one');
  await assert.rejects(createUser('only_one'), { code: 11000 });
});

test('MongoDB deletes expired sessions by itself', async () => {
  const indexes = await Session.collection.indexes();
  assert.equal(indexes.find((index) => index.key.expiresAt)?.expireAfterSeconds, 0);
});

test('a query never returns the password hash by accident', async () => {
  await createUser('private_hash');
  const user = await User.findOne({ username: 'private_hash' });
  assert.equal(user.passwordHash, undefined);
});

test('a search with an unknown field is an error, not "everything"', async () => {
  await assert.rejects(User.find({ usrname: 'typo' }), /strict/i);
});
