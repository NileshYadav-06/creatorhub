import { createComment, deleteComment, listComments, updateComment } from '../services/comment.service.js';

export async function showComments(req, res) {
  res.json(await listComments(req.params.id, req.user, req.filters));
}

export async function addComment(req, res) {
  res.status(201).json(await createComment(req.params.id, req.user, req.body));
}

export async function editComment(req, res) {
  res.json(await updateComment(req.params.id, req.user, req.body.text));
}

export async function removeComment(req, res) {
  await deleteComment(req.params.id, req.user);
  res.status(204).end();
}
