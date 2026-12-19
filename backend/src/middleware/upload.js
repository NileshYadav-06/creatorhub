import { randomUUID } from 'node:crypto';
import { rm } from 'node:fs/promises';
import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from '../lib/errors.js';
import { temporaryFolder } from '../storage/localStorage.js';

const maxFileMb = Math.max(env.maxVideoMb, env.maxPostImageMb, env.maxProfileImageMb);

const receiveFile = multer({
  storage: multer.diskStorage({
    destination: temporaryFolder,
    filename: (req, file, callback) => callback(null, randomUUID()),
  }),
  // Multer stops as soon as a limit is reached and deletes the part it has. At this
  // moment we don't know yet what the file is, so this is the limit for the largest
  // kind. media.service.js checks the exact one.
  limits: { fileSize: maxFileMb * 1024 * 1024, files: 1, fields: 5, fieldSize: 1000 },
}).single('file');

function toAppError(err) {
  if (!(err instanceof multer.MulterError)) {
    return err;
  }
  if (err.code === 'LIMIT_FILE_SIZE') {
    return new AppError(413, 'FILE_TOO_LARGE', `This file is too large. The limit is ${maxFileMb} MB.`);
  }
  return new AppError(400, 'VALIDATION_ERROR', 'This upload is not valid.');
}

// Receives one file in the form field "file". Run it after requireAuth, so
// visitors can't fill our disk.
export function uploadFile(req, res, next) {
  // Whatever happens later: when the request is over, nothing may be left in the
  // temporary folder. A file that was accepted has been moved away by then.
  res.on('close', () => {
    if (req.file) {
      rm(req.file.path, { force: true }).catch((err) => console.error('[error] temporary file:', err.code));
    }
  });

  receiveFile(req, res, (err) => {
    if (err) {
      return next(toAppError(err));
    }
    next(req.file ? undefined : new AppError(400, 'VALIDATION_ERROR', 'Choose a file.', { file: 'Choose a file.' }));
  });
}
