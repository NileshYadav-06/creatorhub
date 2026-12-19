import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { AppError } from '../lib/errors.js';
import { detectFileType } from '../lib/fileType.js';
import { Media } from '../models/Media.js';
import { User } from '../models/User.js';
import { isBlockedBetween } from '../policies/blocks.js';
import { removeFile, saveFile } from '../storage/localStorage.js';
import { canViewPostWithId } from './postVisibility.service.js';

function getLimitMb(kind, purpose) {
  if (kind === 'video') {
    return env.maxVideoMb;
  }
  return purpose === 'post' ? env.maxPostImageMb : env.maxProfileImageMb;
}

export async function createMedia(owner, file, purpose) {
  const type = await detectFileType(file.path);
  if (!type || (type.kind === 'video' && purpose !== 'post')) {
    const formats = purpose === 'post' ? 'a JPEG, PNG or WebP picture, or an MP4 or WebM video' : 'a JPEG, PNG or WebP picture';
    throw new AppError(415, 'UNSUPPORTED_FILE', `Use ${formats}.`);
  }
  const limitMb = getLimitMb(type.kind, purpose);
  if (file.size > limitMb * 1024 * 1024) {
    throw new AppError(413, 'FILE_TOO_LARGE', `This ${type.kind} is too large. The limit is ${limitMb} MB.`);
  }

  // The record comes first. If saving the file fails, a record without a file
  // is left, and the cleanup finds it. A file without a record would stay forever.
  const storageKey = randomUUID();
  const media = await Media.create({ ownerId: owner._id, purpose, ...type, sizeBytes: file.size, storageKey });
  await saveFile(file.path, storageKey);
  return media;
}

// Deletes the file and its record. Set the status to "deleting" before. If it fails,
// the record stays, and the cleanup tries again. The user doesn't need to know.
async function removeMedia(media) {
  try {
    await removeFile(media.storageKey);
    await Media.deleteOne({ _id: media._id });
  } catch (err) {
    console.error(`[error] could not remove media ${media.id}:`, err.code ?? err.name);
  }
}

// Removes everything with the status "deleting" that also matches the filter
export async function removeDeletingMedia(filter = {}) {
  for await (const media of Media.find({ ...filter, status: 'deleting' }).cursor()) {
    await removeMedia(media);
  }
}

// For a file that was uploaded for a post, but isn't wanted any more
export async function discardMedia(id, owner) {
  const isId = mongoose.isObjectIdOrHexString(id);
  const conditions = { _id: id, ownerId: owner._id, status: 'temporary' };
  if (!isId || (await Media.updateOne(conditions, { status: 'deleting' })).matchedCount === 0) {
    throw new AppError(404, 'NOT_FOUND', 'This file does not exist.');
  }
  await removeDeletingMedia({ _id: id });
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
// transaction, so give them to removeDeletingMedia after it has succeeded.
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
      await Media.updateOne({ _id: oldId }, { status: 'deleting' });
    }
  }
  return replacedIds;
}

// Marks the files of a new post as used. Call it inside the transaction that
// creates the post: then there is never a post without its files, and a file is
// never used by two posts. Returns the files in the order of "ids".
export async function attachToPost(ids, authorId, postId) {
  const conditions = { _id: ids, ownerId: authorId, purpose: 'post', status: 'temporary' };
  const files = await Media.find(conditions);
  const { modifiedCount } = await Media.updateMany(conditions, { status: 'attached', postId });

  if (files.length !== ids.length || modifiedCount !== ids.length) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Check the marked fields.', {
      media: 'One of the files is no longer there. Remove it and add it again.',
    });
  }
  return ids.map((id) => files.find((file) => file.id === id));
}

// Returns the media if this viewer may see it. Anything else looks like
// it doesn't exist.
export async function findVisibleMedia(id, viewer) {
  const media = mongoose.isObjectIdOrHexString(id) ? await Media.findById(id) : null;
  if (media && media.status !== 'deleting' && (await canViewMedia(media, viewer))) {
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
  if (media.postId) {
    return canViewPostWithId(media.postId, viewer);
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
