// Keeps uploaded files in a folder on this computer. Only this file knows that.
// To use another storage later, write a file with the same functions.
import { mkdirSync } from 'node:fs';
import { readdir, rename, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';
import { AppError } from '../lib/errors.js';

// Uploads arrive here first and are checked
export const temporaryFolder = path.join(env.storageFolder, 'temp');
const mediaFolder = path.join(env.storageFolder, 'media');

mkdirSync(temporaryFolder, { recursive: true });
mkdirSync(mediaFolder, { recursive: true });

// The key is a random name made by us, never the name of the uploaded file.
// A name like "../../server.js" could otherwise overwrite our own files.
export async function saveFile(temporaryPath, key) {
  await rename(temporaryPath, path.join(mediaFolder, key));
}

// Doesn't complain if the file is already gone
export async function removeFile(key) {
  await rm(path.join(mediaFolder, key), { force: true });
}

// For uploads that were interrupted by a crash
export async function removeOldTemporaryFiles(oldestDate) {
  for (const name of await readdir(temporaryFolder)) {
    const filePath = path.join(temporaryFolder, name);
    // An upload that ends right now can disappear in between
    const info = await stat(filePath).catch(() => null);
    if (info && info.mtime < oldestDate) {
      await rm(filePath, { force: true });
    }
  }
}

// Sends the file to the browser. Express also answers requests for a part
// of the file. Videos need that to jump to another position.
export function sendFile(res, key) {
  return new Promise((resolve, reject) => {
    res.sendFile(key, { root: mediaFolder, cacheControl: false }, (err) => {
      if (!err || err.code === 'ECONNABORTED' || res.headersSent) {
        resolve(); // sent, or the visitor left before the end
      } else if (err.code === 'ENOENT') {
        reject(new AppError(404, 'NOT_FOUND', 'This file does not exist.'));
      } else {
        reject(err);
      }
    });
  });
}
