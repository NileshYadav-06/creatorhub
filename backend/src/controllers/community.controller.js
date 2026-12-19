import {
  createCommunity,
  deleteCommunity,
  getCommunity,
  listCommunities,
  listUserCommunities,
  setArchived,
  updateCommunity,
} from '../services/community.service.js';
import {
  changeRole,
  decideRequest,
  joinCommunity,
  leaveCommunity,
  listMembers,
  listRequests,
} from '../services/membership.service.js';

export async function showDirectory(req, res) {
  res.json(await listCommunities(req.user, req.filters));
}

export async function showUserCommunities(req, res) {
  res.json(await listUserCommunities(req.params.username, req.user, req.filters));
}

export async function create(req, res) {
  res.status(201).json(await createCommunity(req.user, req.body));
}

export async function show(req, res) {
  res.json(await getCommunity(req.params.slug, req.user));
}

export async function update(req, res) {
  res.json(await updateCommunity(req.params.slug, req.user, req.body));
}

export async function archive(req, res) {
  res.json(await setArchived(req.params.slug, req.user, true));
}

export async function reopen(req, res) {
  res.json(await setArchived(req.params.slug, req.user, false));
}

export async function remove(req, res) {
  await deleteCommunity(req.params.slug, req.user, req.body.confirmName);
  res.status(204).end();
}

export async function join(req, res) {
  res.json(await joinCommunity(req.params.slug, req.user));
}

export async function leave(req, res) {
  res.json(await leaveCommunity(req.params.slug, req.user));
}

export async function showMembers(req, res) {
  res.json(await listMembers(req.params.slug, req.user, req.filters));
}

export async function showRequests(req, res) {
  res.json(await listRequests(req.params.slug, req.user, req.filters));
}

export async function answerRequest(req, res) {
  await decideRequest(req.params.slug, req.user, req.params.username, req.body.decision);
  res.status(204).end();
}

export async function setRole(req, res) {
  await changeRole(req.params.slug, req.user, req.params.username, req.body.role);
  res.status(204).end();
}
