import assert from 'node:assert/strict';
import { test } from 'node:test';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import { Session } from '../src/models/Session.js';
import { User } from '../src/models/User.js';
import { setPassword } from '../src/services/auth.service.js';
import { createAccountValues, get, getCookie, post, registerAccount } from './helpers/client.js';
import { useTestDatabase } from './helpers/database.js';

useTestDatabase();
const app = createApp();

test('register creates an account, logs in and never shows the password hash', async () => {
  const values = createAccountValues({ email: '  Maya@Example.com ', username: 'Maya_Makes' });
  const response = await post(app, '/auth/register', values);

  assert.equal(response.status, 201);
  assert.ok(!/password|hash/i.test(response.text));
  assert.equal(response.body.email, 'maya@example.com');
  assert.equal(response.body.username, 'maya_makes');
  assert.equal(response.body.role, 'user');

  const me = await get(app, '/auth/me', { cookie: getCookie(response) });
  assert.equal(me.status, 200);
  assert.equal(me.body.username, 'maya_makes');

  const saved = await User.findById(response.body.id).select('+passwordHash');
  assert.notEqual(saved.passwordHash, values.password);
  assert.ok(await bcrypt.compare(values.password, saved.passwordHash));
});

test('the cookie is protected, and the database stores only a hash of it', async () => {
  const response = await post(app, '/auth/register', createAccountValues());
  const header = response.headers['set-cookie'][0];
  assert.match(header, /HttpOnly/);
  assert.match(header, /SameSite=Lax/);

  const token = getCookie(response).split('=')[1];
  const session = await Session.findOne({ userId: response.body.id });
  assert.ok(token.length >= 43);
  assert.ok(!JSON.stringify(session).includes(token));
});

test('nobody can make themselves an admin while registering', async () => {
  const { user } = await registerAccount(app, { role: 'admin', status: 'suspended' });
  const saved = await User.findById(user.id);

  assert.equal(saved.role, 'user');
  assert.equal(saved.status, 'active');
});

test('duplicate email and username are refused, also with other capital letters', async () => {
  const { values } = await registerAccount(app);

  const sameEmail = await post(app, '/auth/register', createAccountValues({ email: values.email.toUpperCase() }));
  assert.equal(sameEmail.status, 409);
  assert.ok(sameEmail.body.error.fields.email);

  const sameName = await post(app, '/auth/register', createAccountValues({ username: values.username.toUpperCase() }));
  assert.equal(sameName.status, 409);
  assert.ok(sameName.body.error.fields.username);
});

test('when many people register the same name at once, exactly one gets it', async () => {
  const requests = Array.from({ length: 8 }, () =>
    post(app, '/auth/register', createAccountValues({ username: 'wanted' })),
  );
  const statuses = (await Promise.all(requests)).map((response) => response.status).sort();

  assert.deepEqual(statuses, [201, 409, 409, 409, 409, 409, 409, 409]);
});

test('bad values are refused with a message for each field', async () => {
  const badValues = {
    email: ['', 'maya', 'maya@', { $ne: null }],
    username: ['', 'ab', 'a'.repeat(21), 'with space', 'émile', 'admin', 'Support', { $gt: '' }],
    displayName: ['', '   ', 'x'.repeat(51), 'two\nlines'],
    password: ['', 'too short', 'x'.repeat(73), 'ü'.repeat(37), { $ne: null }],
  };

  const { registerSchema } = await import('../src/schemas/auth.schema.js');
  for (const [field, values] of Object.entries(badValues)) {
    for (const value of values) {
      const result = registerSchema.safeParse(createAccountValues({ [field]: value }));
      assert.equal(result.success, false, `${field} should refuse ${JSON.stringify(value)}`);
      assert.deepEqual([...new Set(result.error.issues.map((issue) => issue.path[0]))], [field]);
    }
  }

  const empty = await post(app, '/auth/register', {});
  assert.equal(empty.status, 400);
  assert.deepEqual(Object.keys(empty.body.error.fields).sort(), ['displayName', 'email', 'password', 'username']);
});

test('login works, and wrong email and wrong password look the same', async () => {
  const { values } = await registerAccount(app);

  const right = await post(app, '/auth/login', { email: values.email, password: values.password });
  assert.equal(right.status, 200);
  assert.equal((await get(app, '/auth/me', { cookie: getCookie(right) })).status, 200);

  const wrongPassword = await post(app, '/auth/login', { email: values.email, password: 'something else' });
  const wrongEmail = await post(app, '/auth/login', { email: 'nobody@example.com', password: values.password });
  assert.equal(wrongPassword.status, 401);
  assert.equal(wrongPassword.body.error.code, 'WRONG_LOGIN');
  assert.deepEqual(wrongPassword.body, wrongEmail.body);
});

test('database operators instead of text are refused', async () => {
  const { values } = await registerAccount(app);

  const password = await post(app, '/auth/login', { email: values.email, password: { $ne: null } });
  const email = await post(app, '/auth/login', { email: { $gt: '' }, password: values.password });
  assert.equal(password.status, 400);
  assert.equal(email.status, 400);
});

test('private routes refuse missing, invented and expired sessions', async () => {
  assert.equal((await get(app, '/auth/me')).status, 401);

  const invented = await get(app, '/auth/me', { cookie: 'creatorhub_session=invented' });
  assert.equal(invented.status, 401);
  assert.equal(invented.body.error.code, 'NOT_LOGGED_IN');
  assert.equal(getCookie(invented), 'creatorhub_session='); // the useless cookie is removed

  const { cookie, user } = await registerAccount(app);
  await Session.updateOne({ userId: user.id }, { expiresAt: new Date(Date.now() - 1000) });
  assert.equal((await get(app, '/auth/me', { cookie })).status, 401);
});

test('logout ends this session on the server, but not the one on another device', async () => {
  const { values, cookie: phone } = await registerAccount(app);
  const laptop = getCookie(await post(app, '/auth/login', values));

  const response = await post(app, '/auth/logout', undefined, { cookie: phone });
  assert.equal(response.status, 204);
  assert.equal(getCookie(response), 'creatorhub_session=');

  // Someone who copied the cookie before the logout can't use it any more
  assert.equal((await get(app, '/auth/me', { cookie: phone })).status, 401);
  assert.equal((await get(app, '/auth/me', { cookie: laptop })).status, 200);

  // Logging out twice is fine
  assert.equal((await post(app, '/auth/logout', undefined, { cookie: phone })).status, 204);
});

test('a suspended account is locked out at once and can not log in', async () => {
  const { values, cookie, user } = await registerAccount(app);
  await User.updateOne({ _id: user.id }, { status: 'suspended' });

  assert.equal((await get(app, '/auth/me', { cookie })).status, 401);

  const login = await post(app, '/auth/login', values);
  assert.equal(login.status, 403);
  assert.equal(login.body.error.code, 'ACCOUNT_SUSPENDED');

  // Without the right password nobody learns that it is suspended
  const guess = await post(app, '/auth/login', { email: values.email, password: 'a wrong guess' });
  assert.equal(guess.body.error.code, 'WRONG_LOGIN');
});

test('other websites can not log in or out', async () => {
  const { values, cookie } = await registerAccount(app);
  const origin = 'https://evil.example';

  assert.equal((await post(app, '/auth/login', values, { origin })).status, 403);
  assert.equal((await post(app, '/auth/logout', undefined, { origin, cookie })).status, 403);
  assert.equal((await get(app, '/auth/me', { cookie })).status, 200);
});

test('a new password ends all sessions', async () => {
  const { values, cookie, user } = await registerAccount(app);
  await setPassword(user.id, 'a brand new password');

  assert.equal((await get(app, '/auth/me', { cookie })).status, 401);
  assert.equal((await post(app, '/auth/login', values)).status, 401);
  const login = await post(app, '/auth/login', { email: values.email, password: 'a brand new password' });
  assert.equal(login.status, 200);
});
