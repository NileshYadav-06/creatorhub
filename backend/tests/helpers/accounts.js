import { Community } from '../../src/models/Community.js';
import { CommunityMember } from '../../src/models/CommunityMember.js';
import { createSession, registerUser } from '../../src/services/auth.service.js';
import { createCommunity } from '../../src/services/community.service.js';
import { createAccountValues } from './client.js';

let number = 0;

// Values for a new community that no other one has
export function createCommunityValues(changes = {}) {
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
export async function createAccount() {
  const document = await registerUser(createAccountValues());
  const { token } = await createSession(document.id);
  return { id: document.id, username: document.username, cookie: `creatorhub_session=${token}`, document };
}

// Creates the community without the API, so the limit of the API doesn't count
export async function createWithOwner(changes) {
  const owner = await createAccount();
  const community = await createCommunity(owner.document, createCommunityValues(changes));
  return { owner, slug: community.slug, path: `/communities/${community.slug}`, name: community.name };
}

export async function addMember(slug, changes = {}) {
  const account = await createAccount();
  const community = await Community.findOne({ slug });
  const values = { role: 'member', status: 'active', ...changes };
  await CommunityMember.create({ communityId: community._id, userId: account.id, ...values });
  if (values.status === 'active') {
    await Community.updateOne({ slug }, { $inc: { memberCount: 1 } });
  }
  return account;
}
