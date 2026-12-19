// The address of an uploaded file, or undefined if there is none
export function getMediaUrl(mediaId) {
  return mediaId ? `/api/v1/media/${mediaId}` : undefined;
}

// Cuts a picture to the right shape and makes it smaller, before it is uploaded.
// That saves time and space. It also removes hidden data: photos from phones
// often contain the place where they were taken.
export async function preparePicture(file, width, height) {
  let picture;
  try {
    picture = await createImageBitmap(file);
  } catch {
    throw new Error("We can't read this file. Use a JPEG, PNG or WebP picture.");
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  // JPEG has no transparency. Without this, transparent parts become black.
  context.fillStyle = "white";
  context.fillRect(0, 0, width, height);

  // Fill the whole area and keep the middle, like "object-fit: cover" in CSS
  const scale = Math.max(width / picture.width, height / picture.height);
  const drawnWidth = picture.width * scale;
  const drawnHeight = picture.height * scale;
  context.drawImage(picture, (width - drawnWidth) / 2, (height - drawnHeight) / 2, drawnWidth, drawnHeight);
  picture.close();

  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
}
