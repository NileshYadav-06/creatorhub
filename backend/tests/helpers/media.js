import { access } from 'node:fs/promises';
import path from 'node:path';
import { env } from '../../src/config/env.js';
import { Media } from '../../src/models/Media.js';
import { pngImage, upload } from './client.js';

// Only the first bytes are real. That is all the server looks at.
export const mp4Video = Buffer.concat([Buffer.from('000000186674797069736f6d', 'hex'), Buffer.alloc(500, 7)]);
export const webmVideo = Buffer.concat([
  Buffer.from('1a45dfa39f4286810142f7810142f2810442f381084282847765626d', 'hex'),
  Buffer.alloc(500, 7),
]);

// Uploads a file for a post and returns what a post needs
export async function uploadForPost(app, cookie, buffer = pngImage) {
  const response = await upload(app, buffer, { cookie, purpose: 'post' });
  if (response.status !== 201) {
    throw new Error(`Upload failed: ${response.text}`);
  }
  return { id: response.body.id, altText: 'A test picture', width: 800, height: 600 };
}

export async function getStorageKey(mediaId) {
  return (await Media.findById(mediaId))?.storageKey;
}

export async function fileExists(storageKey) {
  if (!storageKey) {
    return false;
  }
  return access(path.join(env.storageFolder, 'media', storageKey)).then(
    () => true,
    () => false,
  );
}
