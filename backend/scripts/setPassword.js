// For a forgotten password: npm run set-password maya
// Creates a new random password and logs the person out everywhere.
import { randomBytes } from 'node:crypto';
import { connectDatabase, disconnectDatabase } from '../src/lib/database.js';
import { User } from '../src/models/User.js';
import { setPassword } from '../src/services/auth.service.js';

const username = process.argv[2]?.toLowerCase();
if (!username) {
  console.error('Which user? Example: npm run set-password maya');
  process.exit(1);
}

await connectDatabase();
const user = await User.findOne({ username });
if (user) {
  const password = randomBytes(12).toString('base64url');
  await setPassword(user.id, password);
  console.log(`New password for ${username}: ${password}`);
} else {
  console.error(`There is no user called ${username}.`);
  process.exitCode = 1;
}
await disconnectDatabase();
