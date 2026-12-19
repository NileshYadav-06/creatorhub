import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../src/app.js';
import { Community } from '../src/models/Community.js';
import { CommunityMember } from '../src/models/CommunityMember.js';
import { Media } from '../src/models/Media.js';
import { User } from '../src/models/User.js';
import { createSession, registerUser } from '../src/services/auth.service.js';
import { createCommunity, updateCommunity } from '../src/services/community.service.js';
import { joinCommunity, leaveCommunity } from '../src/services/membership.service.js';
import { createAccountValues, del, get, patch, pngImage, post, put, upload } from './helpers/client.js';
import { useTestDatabase } from './helpers/database.js';

useTestDatabase();
const app = createApp();

let number = 0;

function createValues(changes = {}) {
  number += 1;
  return {
    name: `Community ${number}`,
    slug: `community-${number}`,
    description: 'A place for testing things',
    category: 'photography',
    hue: 'lake',
    visibility: 'public',
    ...changes,
  };
}

// Without the API, because the limit for registrations would stop this file
async function createAccount() {
  const document = await registerUser(createAccountValues());
  const { token } = await createSession(document.id);
  return { id: document.id, username: document.username, cookie: `creatorhub_session=${token}`, document };
}

// Creates the community without the API, so the limit of the API doesn't count
async function createWithOwner(changes) {
  const owner = await createAccount();
  const community = await createCommunity(owner.document, createValues(changes));
  return { owner, slug: community.slug, path: `/communities/${community.slug}`, name: community.name };
}

async function addMember(slug, changes = {}) {
  const account = await createAccount();
  const community = await Community.findOne({ slug });
  const values = { role: 'member', status: 'active', ...changes };
  await CommunityMember.create({ communityId: community._id, userId: account.id, ...values });
  if (values.status === 'active') {
    await Community.updateOne({ slug }, { $inc: { memberCount: 1 } });
  }
  return account;
}

// The saved number must always be the real number of active members
async function checkMemberCount(slug, expected) {
  const community = await Community.findOne({ slug });
  assert.equal(await CommunityMember.countDocuments({ communityId: community._id, status: 'active' }), expected);
  assert.equal(community.memberCount, expected);
}

function getSlugs(response) {
  return response.body.items.map((item) => item.slug);
}

function getNames(response) {
  return response.body.items.map((item) => item.username);
}

test('creating a community makes its creator the owner', async () => {
  const account = await createAccount();
  const values = createValues({ slug: 'Film-Cameras', rules: ['Be kind', 'No ads'] });
  const response = await post(app, '/communities', values, { cookie: account.cookie });

  assert.equal(response.status, 201);
  assert.equal(response.body.slug, 'film-cameras');
  assert.equal(response.body.memberCount, 1);
  assert.deepEqual(response.body.rules, ['Be kind', 'No ads']);
  assert.deepEqual(response.body.membership, { role: 'owner', status: 'active' });

  const seenByVisitor = await get(app, '/communities/film-cameras');
  assert.equal(seenByVisitor.status, 200);
  assert.equal(seenByVisitor.body.membership, null);
  assert.equal(seenByVisitor.body.canSeeInside, true);
  assert.equal(seenByVisitor.body.openRequestCount, undefined);

  assert.equal((await post(app, '/communities', createValues())).status, 401);
});

test('an address can exist only once, also when created at the same moment', async () => {
  const account = await createAccount();
  const create = () => createCommunity(account.document, createValues({ slug: 'only-once' }));
  const results = await Promise.allSettled([create(), create(), create(), create()]);

  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
  const failed = results.find((result) => result.status === 'rejected').reason;
  assert.equal(failed.statusCode, 409);
  assert.ok(failed.fields.slug);

  // The failed ones must not leave a membership without a community behind
  assert.equal(await CommunityMember.countDocuments({ userId: account.id }), 1);
});

test('bad values are refused with a message for the right field', async () => {
  const { createCommunitySchema } = await import('../src/schemas/community.schema.js');
  const badValues = {
    name: ['', 'ab', 'x'.repeat(51), 'two\nlines', { $ne: null }],
    slug: ['', 'ab', 'x'.repeat(31), 'with space', '-start', 'end-', 'two--dashes', 'new', 'Settings', 'a/b', '../x'],
    description: ['', 'short', 'x'.repeat(501), null],
    category: ['', 'weapons', null],
    hue: ['', '#ff0000', 'moss; color: red'],
    visibility: ['', 'secret'],
    rules: ['text', [''], ['x'.repeat(201)], Array(16).fill('Be kind'), [{ $ne: null }]],
  };
  for (const [field, values] of Object.entries(badValues)) {
    for (const value of values) {
      const result = createCommunitySchema.safeParse(createValues({ [field]: value }));
      assert.equal(result.success, false, `${field} should refuse ${JSON.stringify(value)}`);
      assert.ok(result.error.issues.every((issue) => issue.path[0] === field));
    }
  }
});

test('people join and leave a public community, and repeating changes nothing', async () => {
  const { slug, path } = await createWithOwner();
  const { cookie } = await createAccount();

  for (let i = 0; i < 2; i += 1) {
    const joined = await put(app, `${path}/membership`, { cookie });
    assert.deepEqual(joined.body, { membership: { role: 'member', status: 'active' }, memberCount: 2 });
  }
  for (let i = 0; i < 2; i += 1) {
    const left = await del(app, `${path}/membership`, { cookie });
    assert.deepEqual(left.body, { membership: null, memberCount: 1 });
  }
  assert.equal((await put(app, `${path}/membership`)).status, 401);
  await checkMemberCount(slug, 1);
});

test('many joins and leaves at the same moment keep the number right', async () => {
  const { slug } = await createWithOwner();
  const accounts = [];
  for (let i = 0; i < 12; i += 1) {
    accounts.push((await createAccount()).document);
  }

  await Promise.all(accounts.flatMap((account) => [joinCommunity(slug, account), joinCommunity(slug, account)]));
  await checkMemberCount(slug, 13);

  await Promise.all(accounts.slice(0, 5).flatMap((account) => [leaveCommunity(slug, account), leaveCommunity(slug, account)]));
  await checkMemberCount(slug, 8);
});

test('a private community shows its description to all, but its members only to members', async () => {
  const { slug, path, owner } = await createWithOwner({ visibility: 'private' });
  const member = await addMember(slug);
  const outsider = await createAccount();

  for (const cookie of [undefined, outsider.cookie]) {
    const details = await get(app, path, { cookie });
    assert.equal(details.status, 200);
    assert.equal(details.body.canSeeInside, false);
    assert.equal(details.body.memberCount, 2);

    const members = await get(app, `${path}/members`, { cookie });
    assert.equal(members.status, 403);
    assert.ok(!members.text.includes(owner.username));
    assert.equal((await get(app, `${path}/members?role=staff`, { cookie })).status, 403);
  }
  assert.deepEqual(getNames(await get(app, `${path}/members`, { cookie: member.cookie })), [member.username, owner.username]);
});

test('a request gives no access until a moderator approves it', async () => {
  const { slug, path, owner } = await createWithOwner({ visibility: 'private' });
  const person = await createAccount();

  const requested = await put(app, `${path}/membership`, { cookie: person.cookie });
  assert.deepEqual(requested.body, { membership: { role: 'member', status: 'pending' }, memberCount: 1 });
  assert.equal((await get(app, path, { cookie: person.cookie })).body.canSeeInside, false);
  assert.equal((await get(app, `${path}/members`, { cookie: person.cookie })).status, 403);

  assert.equal((await get(app, path, { cookie: owner.cookie })).body.openRequestCount, 1);
  assert.deepEqual(getNames(await get(app, `${path}/requests`, { cookie: owner.cookie })), [person.username]);

  const approve = () =>
    post(app, `${path}/requests/${person.username}`, { decision: 'approve' }, { cookie: owner.cookie });
  // Two moderators who click at the same time count as one
  const statuses = (await Promise.all([approve(), approve()])).map((response) => response.status).sort();
  assert.deepEqual(statuses, [204, 404]);
  assert.equal((await get(app, `${path}/members`, { cookie: person.cookie })).status, 200);
  await checkMemberCount(slug, 2);
});

test('a request can be rejected or taken back', async () => {
  const { slug, path, owner } = await createWithOwner({ visibility: 'private' });
  const person = await createAccount();

  await put(app, `${path}/membership`, { cookie: person.cookie });
  const rejected = await post(app, `${path}/requests/${person.username}`, { decision: 'reject' }, { cookie: owner.cookie });
  assert.equal(rejected.status, 204);
  assert.equal((await get(app, path, { cookie: person.cookie })).body.membership, null);

  await put(app, `${path}/membership`, { cookie: person.cookie });
  assert.equal((await del(app, `${path}/membership`, { cookie: person.cookie })).body.membership, null);
  assert.deepEqual(getNames(await get(app, `${path}/requests`, { cookie: owner.cookie })), []);
  await checkMemberCount(slug, 1);
});

test('the owner can not leave', async () => {
  const { slug, path, owner } = await createWithOwner();
  assert.equal((await del(app, `${path}/membership`, { cookie: owner.cookie })).status, 409);
  await checkMemberCount(slug, 1);
});

test('a ban can not be removed by leaving and joining again', async () => {
  const { slug, path } = await createWithOwner();
  const banned = await addMember(slug, { status: 'banned' });

  assert.equal((await del(app, `${path}/membership`, { cookie: banned.cookie })).status, 403);
  assert.equal((await put(app, `${path}/membership`, { cookie: banned.cookie })).status, 403);
  assert.equal((await get(app, `${path}/members`, { cookie: banned.cookie })).status, 403);
  assert.equal((await get(app, path, { cookie: banned.cookie })).body.canSeeInside, false);
});

// Every action with every role. The numbers are the expected answers.
const roleMatrix = {
  'change the settings': {
    run: (c, cookie) => patch(app, c.path, { description: 'A new description' }, { cookie }),
    expected: { visitor: 401, user: 403, pending: 403, banned: 403, member: 403, moderator: 403, otherOwner: 403, owner: 200 },
  },
  'see open requests': {
    run: (c, cookie) => get(app, `${c.path}/requests`, { cookie }),
    expected: { visitor: 401, user: 403, pending: 403, banned: 403, member: 403, moderator: 200, otherOwner: 403, owner: 200 },
  },
  'approve a request': {
    run: async (c, cookie) => {
      const person = await addMember(c.slug, { status: 'pending' });
      return post(app, `${c.path}/requests/${person.username}`, { decision: 'approve' }, { cookie });
    },
    expected: { visitor: 401, user: 403, pending: 403, banned: 403, member: 403, moderator: 204, otherOwner: 403, owner: 204 },
  },
  'choose a moderator': {
    run: async (c, cookie) => {
      const person = await addMember(c.slug);
      return patch(app, `${c.path}/members/${person.username}`, { role: 'moderator' }, { cookie });
    },
    expected: { visitor: 401, user: 403, pending: 403, banned: 403, member: 403, moderator: 403, otherOwner: 403, owner: 204 },
  },
  archive: {
    run: (c, cookie) => post(app, `${c.path}/archive`, undefined, { cookie }),
    expected: { visitor: 401, user: 403, pending: 403, banned: 403, member: 403, moderator: 403, otherOwner: 403, owner: 200 },
  },
  reopen: {
    run: (c, cookie) => del(app, `${c.path}/archive`, { cookie }),
    expected: { visitor: 401, user: 403, pending: 403, banned: 403, member: 403, moderator: 403, otherOwner: 403, owner: 200 },
  },
};

// One private community with a person in every role
async function createRoles() {
  const community = await createWithOwner({ visibility: 'private' });
  const { slug, owner } = community;
  const cookies = {
    visitor: undefined,
    user: (await createAccount()).cookie,
    pending: (await addMember(slug, { status: 'pending' })).cookie,
    banned: (await addMember(slug, { status: 'banned' })).cookie,
    member: (await addMember(slug)).cookie,
    moderator: (await addMember(slug, { role: 'moderator' })).cookie,
    otherOwner: (await createWithOwner()).owner.cookie, // power ends at the own community
    owner: owner.cookie,
  };
  return { community, cookies };
}

for (const [action, { run, expected }] of Object.entries(roleMatrix)) {
  test(`role matrix: ${action}`, async () => {
    const { community, cookies } = await createRoles();
    for (const [role, status] of Object.entries(expected)) {
      assert.equal((await run(community, cookies[role])).status, status, `${role} should get ${status}`);
    }
  });
}

test('nobody can make themselves owner or moderator', async () => {
  const { slug, path, owner } = await createWithOwner();
  const member = await addMember(slug);

  const self = await patch(app, `${path}/members/${member.username}`, { role: 'moderator' }, { cookie: member.cookie });
  assert.equal(self.status, 403);
  const asOwner = await patch(app, `${path}/members/${member.username}`, { role: 'owner' }, { cookie: owner.cookie });
  assert.equal(asOwner.status, 400);
  const ownRole = await patch(app, `${path}/members/${owner.username}`, { role: 'member' }, { cookie: owner.cookie });
  assert.equal(ownRole.status, 409);
  const stranger = await createAccount();
  const notMember = await patch(app, `${path}/members/${stranger.username}`, { role: 'moderator' }, { cookie: owner.cookie });
  assert.equal(notMember.status, 404);

  // Protected fields in the settings are ignored
  await patch(app, path, { memberCount: 999, ownerId: member.id, slug: 'stolen', status: 'archived' }, { cookie: owner.cookie });
  const saved = await Community.findOne({ slug });
  assert.equal(saved.memberCount, 2);
  assert.equal(String(saved.ownerId), owner.id);
  assert.equal(saved.status, 'active');
});

test('opening a private community accepts the open requests', async () => {
  const { slug, path, owner } = await createWithOwner({ visibility: 'private' });
  await addMember(slug, { status: 'pending' });
  await addMember(slug, { status: 'pending' });
  const banned = await addMember(slug, { status: 'banned' });

  const response = await patch(app, path, { visibility: 'public' }, { cookie: owner.cookie });
  assert.equal(response.body.memberCount, 3);
  await checkMemberCount(slug, 3);
  assert.equal((await CommunityMember.findOne({ userId: banned.id })).status, 'banned');
});

test('asking to join while the community opens never leaves a request behind', async () => {
  for (let i = 0; i < 10; i += 1) {
    const { slug, owner } = await createWithOwner({ visibility: 'private' });
    const person = await createAccount();
    await Promise.allSettled([
      joinCommunity(slug, person.document),
      updateCommunity(slug, owner.document, { visibility: 'public' }),
    ]);
    const { _id, memberCount } = await Community.findOne({ slug });
    assert.equal(await CommunityMember.countDocuments({ communityId: _id, status: 'pending' }), 0);
    await checkMemberCount(slug, memberCount);
  }
});

test('an archived community is read-only and not in the directory', async () => {
  const { slug, path, owner } = await createWithOwner({ name: 'Archivetest' });
  const member = await addMember(slug);
  const { cookie } = await createAccount();
  assert.deepEqual(getSlugs(await get(app, '/communities?q=archivetest')), [slug]);

  await post(app, `${path}/archive`, undefined, { cookie: owner.cookie });
  assert.deepEqual(getSlugs(await get(app, '/communities?q=archivetest')), []);
  assert.equal((await get(app, path)).body.status, 'archived');
  assert.equal((await put(app, `${path}/membership`, { cookie })).status, 409);
  assert.equal((await patch(app, path, { name: 'New name' }, { cookie: owner.cookie })).status, 409);
  // Leaving is always possible
  assert.equal((await del(app, `${path}/membership`, { cookie: member.cookie })).status, 200);

  await del(app, `${path}/archive`, { cookie: owner.cookie });
  assert.equal((await put(app, `${path}/membership`, { cookie })).status, 200);
});

test('deleting needs the owner and the exact name, and removes everything', async () => {
  const { slug, path, name, owner } = await createWithOwner();
  const moderator = await addMember(slug, { role: 'moderator' });
  const { body: picture } = await upload(app, pngImage, { cookie: owner.cookie });
  await patch(app, path, { avatarId: picture.id }, { cookie: owner.cookie });
  const { _id } = await Community.findOne({ slug });

  const remove = (cookie, confirmName) => del(app, path, { cookie, body: { confirmName } });
  assert.equal((await remove(moderator.cookie, name)).status, 403);
  assert.equal((await remove(owner.cookie, 'something else')).status, 400);
  assert.equal((await remove(owner.cookie, undefined)).status, 400);
  assert.equal((await remove(owner.cookie, name)).status, 204);

  assert.equal((await get(app, path)).status, 404);
  assert.equal(await CommunityMember.countDocuments({ communityId: _id }), 0);
  assert.equal(await Media.countDocuments({ _id: picture.id }), 0);
});

test('pictures of a community are public and stay when the owner is suspended', async () => {
  const { path, owner } = await createWithOwner({ visibility: 'private' });
  const { body: picture } = await upload(app, pngImage, { cookie: owner.cookie, purpose: 'cover' });
  assert.equal((await get(app, `/media/${picture.id}`)).status, 404);

  const response = await patch(app, path, { coverId: picture.id }, { cookie: owner.cookie });
  assert.equal(response.body.coverId, picture.id);
  assert.equal((await get(app, `/media/${picture.id}`)).status, 200);

  // It belongs to the community now, so it can't also become a profile picture
  assert.equal((await patch(app, '/users/me', { coverId: picture.id }, { cookie: owner.cookie })).status, 400);

  await User.updateOne({ _id: owner.id }, { status: 'suspended' });
  assert.equal((await get(app, `/media/${picture.id}`)).status, 200);
});

test('the directory sorts, filters and pages without duplicates', async () => {
  const owner = await createAccount();
  const slugs = [];
  for (const [i, memberCount] of [5, 9, 5, 1, 5].entries()) {
    const values = createValues({ name: `Pagetest ${i}`, category: i < 4 ? 'music' : 'books' });
    const { slug } = await createCommunity(owner.document, values);
    await Community.updateOne({ slug }, { memberCount });
    slugs.push(slug);
  }
  const [a, b, c, d, e] = slugs;

  // Three have the same number of members, and the border of the page is among them
  const first = await get(app, '/communities?q=pagetest&limit=2');
  const second = await get(app, `/communities?q=pagetest&limit=2&cursor=${first.body.nextCursor}`);
  const third = await get(app, `/communities?q=pagetest&limit=2&cursor=${second.body.nextCursor}`);
  assert.deepEqual([first, second, third].flatMap(getSlugs), [b, e, c, a, d]);
  assert.equal(third.body.nextCursor, null);

  assert.deepEqual(getSlugs(await get(app, '/communities?q=pagetest&sort=newest')), [e, d, c, b, a]);
  assert.deepEqual(getSlugs(await get(app, '/communities?q=pagetest&category=books')), [e]);

  for (const query of ['category=weapons', 'sort=random', `sort=newest&cursor=${first.body.nextCursor}`, 'cursor=5_x']) {
    assert.equal((await get(app, `/communities?${query}`)).status, 400, query);
  }
});

test('the search finds starts of words, and special characters are harmless', async () => {
  const { slug } = await createWithOwner({ name: 'Zebra Öl C++ (Berlin)', description: 'Quokka pictures, mostly' });

  for (const q of ['zeb', 'ZEBRA', 'öl', 'c++', '(ber', 'quokka', 'Zebra Öl']) {
    assert.deepEqual(getSlugs(await get(app, `/communities?q=${encodeURIComponent(q)}`)), [slug], q);
  }
  for (const q of ['ebra', '.*', 'z.bra', '^', '$', '[', '\\', 'uokka']) {
    const response = await get(app, `/communities?q=${encodeURIComponent(q)}`);
    assert.equal(response.status, 200);
    assert.deepEqual(getSlugs(response), [], q);
  }
});

test('others do not see in which private communities someone is', async () => {
  const open = await createWithOwner();
  const secret = await createWithOwner({ visibility: 'private' });
  const person = await createAccount();
  await joinCommunity(open.slug, person.document);
  await joinCommunity(secret.slug, person.document);
  const path = `/users/${person.username}/communities`;

  // Only requested so far
  assert.deepEqual(getSlugs(await get(app, path, { cookie: person.cookie })), [open.slug]);

  await post(app, `${secret.path}/requests/${person.username}`, { decision: 'approve' }, { cookie: secret.owner.cookie });
  assert.deepEqual(getSlugs(await get(app, path, { cookie: person.cookie })), [secret.slug, open.slug]);
  assert.deepEqual(getSlugs(await get(app, path)), [open.slug]);
  assert.deepEqual(getSlugs(await get(app, path, { cookie: open.owner.cookie })), [open.slug]);
});

test('people who blocked each other do not meet in the member list, but moderators see all', async () => {
  const { slug, path, owner } = await createWithOwner();
  const maya = await addMember(slug);
  const sam = await addMember(slug);
  await put(app, `/users/${sam.username}/block`, { cookie: maya.cookie });
  await put(app, `/users/${sam.username}/block`, { cookie: owner.cookie });

  const namesSeenBy = async (cookie) => getNames(await get(app, `${path}/members`, { cookie }));
  assert.deepEqual(await namesSeenBy(maya.cookie), [maya.username, owner.username]);
  assert.deepEqual(await namesSeenBy(sam.cookie), [sam.username]);
  assert.deepEqual(await namesSeenBy(owner.cookie), [sam.username, maya.username, owner.username]);
  assert.deepEqual(getNames(await get(app, `${path}/members?role=staff`)), [owner.username]);
});
