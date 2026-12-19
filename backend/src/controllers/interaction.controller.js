import { bookmarkPost, likePost, listBookmarks, removeBookmark, unlikePost } from '../services/interaction.service.js';

export async function like(req, res) {
  res.json(await likePost(req.params.id, req.user));
}

export async function unlike(req, res) {
  res.json(await unlikePost(req.params.id, req.user));
}

export async function saveBookmark(req, res) {
  res.json(await bookmarkPost(req.params.postId, req.user));
}

export async function deleteBookmark(req, res) {
  res.json(await removeBookmark(req.params.postId, req.user));
}

export async function showBookmarks(req, res) {
  res.json(await listBookmarks(req.user, req.filters));
}
