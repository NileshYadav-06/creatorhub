// The same limit as MAX_VIDEO_MB in the backend. Checked here too, so nobody
// waits for an upload that will be refused.
const MAX_VIDEO_MB = 60;
// Larger pictures are made smaller. This is sharp on every usual screen.
const MAX_PICTURE_SIZE = 2048;

// The address of an uploaded file, or undefined if there is none
export function getMediaUrl(mediaId) {
  return mediaId ? `/api/v1/media/${mediaId}` : undefined;
}

async function readPicture(file) {
  try {
    return await createImageBitmap(file);
  } catch {
    throw new Error("We can't read this file. Use a JPEG, PNG or WebP picture.");
  }
}

// Draws the picture again as a JPEG file. That also removes hidden data: photos
// from phones often contain the place where they were taken.
function drawAsJpeg(picture, width, height, { x, y, drawnWidth, drawnHeight }) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  // JPEG has no transparency. Without this, transparent parts become black.
  context.fillStyle = "white";
  context.fillRect(0, 0, width, height);
  context.drawImage(picture, x, y, drawnWidth, drawnHeight);
  picture.close();
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
}

// For avatars and covers: cuts a picture to the right shape
export async function preparePicture(file, width, height) {
  const picture = await readPicture(file);

  // Fill the whole area and keep the middle, like "object-fit: cover" in CSS
  const scale = Math.max(width / picture.width, height / picture.height);
  const drawnWidth = picture.width * scale;
  const drawnHeight = picture.height * scale;
  return drawAsJpeg(picture, width, height, {
    x: (width - drawnWidth) / 2,
    y: (height - drawnHeight) / 2,
    drawnWidth,
    drawnHeight,
  });
}

// For posts: keeps the shape. Returns { blob, width, height }.
export async function preparePostPicture(file) {
  const picture = await readPicture(file);
  const scale = Math.min(1, MAX_PICTURE_SIZE / Math.max(picture.width, picture.height));
  const width = Math.max(1, Math.round(picture.width * scale));
  const height = Math.max(1, Math.round(picture.height * scale));
  const blob = await drawAsJpeg(picture, width, height, { x: 0, y: 0, drawnWidth: width, drawnHeight: height });
  return { blob, width, height };
}

// Videos are uploaded as they are. This checks that a browser can play the video:
// the server can't, because it doesn't look inside. Returns { blob, width, height }.
export function preparePostVideo(file) {
  if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
    const size = Math.ceil(file.size / 1024 / 1024);
    return Promise.reject(new Error(`This video is ${size} MB. The limit is ${MAX_VIDEO_MB} MB.`));
  }

  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    const url = URL.createObjectURL(file);
    const fail = () => {
      URL.revokeObjectURL(url);
      reject(new Error("This browser can't play the video. Use an MP4 (H.264) or WebM file."));
    };

    video.preload = "metadata";
    video.muted = true;
    video.onloadedmetadata = () => {
      // A file with only sound has no size
      if (!video.videoWidth || !video.videoHeight) {
        return fail();
      }
      URL.revokeObjectURL(url);
      resolve({ blob: file, width: video.videoWidth, height: video.videoHeight });
    };
    video.onerror = fail;
    video.src = url;
  });
}
