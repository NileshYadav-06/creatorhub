import { Media } from '../models/Media.js';
import { removeDeletingMedia } from '../services/media.service.js';
import { removeOldTemporaryFiles } from '../storage/localStorage.js';

const HOUR = 60 * 60 * 1000;
const MAX_AGE = 24 * HOUR;

// Deletes files that nobody needs: uploaded more than a day ago but never used,
// and files whose removal failed before.
export async function cleanUpMedia(now = Date.now()) {
  const oldest = new Date(now - MAX_AGE);

  // Change the status first, so a file that is being published right now is not deleted
  await Media.updateMany({ status: 'temporary', updatedAt: { $lt: oldest } }, { status: 'deleting' });
  await removeDeletingMedia();

  // Parts of uploads that were interrupted by a crash
  await removeOldTemporaryFiles(oldest);
}

// Runs now and then every hour. Returns a function that stops it.
export function startMediaCleanup() {
  let isRunning = false;

  async function run() {
    if (isRunning) {
      return;
    }
    isRunning = true;
    try {
      await cleanUpMedia();
    } catch (err) {
      // The next run tries again
      console.error('[error] media cleanup:', err.code ?? err.name);
    } finally {
      isRunning = false;
    }
  }

  run();
  const timer = setInterval(run, HOUR);
  return () => clearInterval(timer);
}
