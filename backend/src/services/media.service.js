import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { AppError } from '../lib/errors.js';
import { detectImageType } from '../lib/imageType.js';
import { Media } from '../models/Media.js';
import { User } from '../models/User.js';
import { isBlockedBetween } from '../policies/blocks.js';
import { removeFile, saveFile } from '../storage/localStorage.js';

export async function createMedia(owner, file, purpose) {
  const mimeType = await detectImageType(file.path);
  if (!mimeType) {
    throw new AppError(415, 'UNSUPPORTED_FILE', 'Use a JPEG, PNG or WebP picture.');
  }

  // The record comes first. If saving the file fails, a record without a file
  // is left, and the cleanup finds it. A file without a record would stay forever.
  const storageKey = randomUUID();
  const media = await Media.create({ ownerId: owner._id, purpose, mimeType, sizeBytes: file.size, storageKey });
  await saveFile(file.path, storageKey);
  return media;
}

// Deletes the file and its record. If it fails, the record stays "temporary",
// so the cleanup can try again. The user doesn't need to know about that.
export async function removeMedia(media) {
  try {
    await removeFile(media.storageKey);
    await Media.deleteOne({ _id: media._id });
  } catch (err) {
    console.error(`[error] could not remove media ${media.id}:`, err.code ?? err.name);
  }
}

// Checks that a new picture belongs to this user, and marks it as used.
// Both must be true, or people could use the private files of others.
async function attachPicture(mediaId, uploaderId, purpose, communityId) {
  const { matchedCount } = await Media.updateOne(
    { _id: mediaId, ownerId: uploaderId, purpose, status: 'temporary' },
    { status: 'attached', communityId },
  );
  if (matchedCount === 0) {
    const field = `${purpose}Id`;
    throw new AppError(400, 'VALIDATION_ERROR', 'Check the marked fields.', { [field]: 'Upload this picture again.' });
  }
}

// Changes avatarId and coverId of "target", a user or a community. Call it inside
// a transaction. Returns the ids of the old pictures. Files can't be part of a
// transaction, so give them to removeMediaByIds after it has succeeded.
export async function swapPictures(target, changes, { uploaderId, communityId = null }) {
  const replacedIds = [];
  for (const purpose of ['avatar', 'cover']) {
    const field = `${purpose}Id`;
    const newId = changes[field];
    const oldId = target[field];
    if (newId === undefined || String(newId) === String(oldId)) {
      continue; // not changed
    }
    if (newId) {
      await attachPicture(newId, uploaderId, purpose, communityId);
    }
    if (oldId) {
      replacedIds.push(oldId);
      await Media.updateOne({ _id: oldId }, { status: 'temporary' });
    }
  }
  return replacedIds;
}

export async function removeMediaByIds(ids) {
  for (const media of await Media.find({ _id: ids })) {
    await removeMedia(media);
  }
}

// Returns the media if this viewer may see it. Anything else looks like
// it doesn't exist.
export async function findVisibleMedia(id, viewer) {
  const media = mongoose.isObjectIdOrHexString(id) ? await Media.findById(id) : null;
  if (media && (await canViewMedia(media, viewer))) {
    return media;
  }
  throw new AppError(404, 'NOT_FOUND', 'This file does not exist.');
}

async function canViewMedia(media, viewer) {
  if (viewer && media.ownerId.equals(viewer._id)) {
    return true;
  }
  if (media.status !== 'attached') {
    return false;
  }
  // Everyone may see the pictures of a community, also of a private one, like its
  // name. They stay when the person who uploaded them is gone.
  if (media.communityId) {
    return true;
  }
  // Other avatars and covers belong to a profile, so the rules of the profile count
  const ownerIsActive = await User.exists({ _id: media.ownerId, status: 'active' });
  return ownerIsActive !== null && !(viewer && (await isBlockedBetween(viewer._id, media.ownerId)));
}
