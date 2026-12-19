import { createPost, deletePost, getPost, listCommunityPosts, listUserPosts, updatePost } from '../services/post.service.js';

export async function publish(req, res) {
  res.status(201).json(await createPost(req.user, req.body));
}

export async function show(req, res) {
  res.json(await getPost(req.params.id, req.user));
}

export async function edit(req, res) {
  res.json(await updatePost(req.params.id, req.user, req.body));
}

export async function remove(req, res) {
  await deletePost(req.params.id, req.user);
  res.status(204).end();
}

export async function showUserPosts(req, res) {
  res.json(await listUserPosts(req.params.username, req.user, req.filters));
}

export async function showCommunityPosts(req, res) {
  res.json(await listCommunityPosts(req.params.slug, req.user, req.filters));
}
