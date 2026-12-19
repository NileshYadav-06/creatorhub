import { createMedia, discardMedia, findVisibleMedia } from '../services/media.service.js';
import { sendFile } from '../storage/localStorage.js';

export async function uploadMedia(req, res) {
  const media = await createMedia(req.user, req.file, req.body.purpose);
  res.status(201).json({ id: media.id, kind: media.kind, mimeType: media.mimeType, sizeBytes: media.sizeBytes });
}

// Only while the file isn't used
export async function deleteMedia(req, res) {
  await discardMedia(req.params.id, req.user);
  res.status(204).end();
}

export async function getMedia(req, res) {
  const media = await findVisibleMedia(req.params.id, req.user);

  // The type that we detected ourselves. With "nosniff" from helmet,
  // the browser will not treat the file as anything else.
  res.type(media.mimeType);
  // Only the browser of this person may keep a copy, not a server in between.
  // After an hour it has to ask again, for example because of a block.
  res.set('Cache-Control', 'private, max-age=3600');
  await sendFile(res, media.storageKey);
}
