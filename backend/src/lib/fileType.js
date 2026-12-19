import { open } from 'node:fs/promises';

// "ftyp" and then the brand: MP4 shares its structure with other formats, for
// example photos of iPhones (heic) and QuickTime (qt). Only these are MP4 videos.
const mp4Brands = /^(isom|iso[2-9]|mp4[12]|avc1|M4V |MSNV|dash)$/;

// Every format starts with the same bytes. The name and the type that the browser
// sends are only claims: anybody can rename a web page to "photo.png".
const signatures = [
  { kind: 'image', mimeType: 'image/jpeg', matches: (bytes) => bytes.toString('hex', 0, 3) === 'ffd8ff' },
  { kind: 'image', mimeType: 'image/png', matches: (bytes) => bytes.toString('hex', 0, 8) === '89504e470d0a1a0a' },
  {
    kind: 'image',
    mimeType: 'image/webp',
    matches: (bytes) => bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP',
  },
  {
    kind: 'video',
    mimeType: 'video/mp4',
    matches: (bytes) => bytes.toString('latin1', 4, 8) === 'ftyp' && mp4Brands.test(bytes.toString('latin1', 8, 12)),
  },
  {
    // WebM and Matroska (mkv) start the same. The word "webm" makes the difference.
    kind: 'video',
    mimeType: 'video/webm',
    matches: (bytes) => bytes.toString('hex', 0, 4) === '1a45dfa3' && bytes.includes('webm'),
  },
];

// Returns the real type as { kind, mimeType }, or null if we don't accept the file.
// SVG is missing on purpose, because it can contain scripts.
export async function detectFileType(filePath) {
  const file = await open(filePath);
  try {
    const { buffer, bytesRead } = await file.read(Buffer.alloc(64), 0, 64, 0);
    const bytes = buffer.subarray(0, bytesRead);
    const found = signatures.find((signature) => signature.matches(bytes));
    return found ? { kind: found.kind, mimeType: found.mimeType } : null;
  } finally {
    await file.close();
  }
}
