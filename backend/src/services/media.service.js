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
  // Avatars and covers belong to a profile, so the rules of the profile count
  const ownerIsActive = await User.exists({ _id: media.ownerId, status: 'active' });
  return ownerIsActive !== null && !(viewer && (await isBlockedBetween(viewer._id, media.ownerId)));
}
