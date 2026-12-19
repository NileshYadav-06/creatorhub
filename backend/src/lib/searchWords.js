// Turns text into simple lowercase words: "Café CAMERAS!" -> ["cafe", "cameras"].
// We save these words with users, communities and posts, and search in them.
export function toSearchWords(...texts) {
  const words = texts
    .join(' ')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '') // remove accents
    .toLowerCase()
    .match(/[\p{L}\p{N}\p{M}]+/gu); // \p{M} is needed for Hindi vowel signs

  return [...new Set(words)].slice(0, 500);
}

// Every word of the search must match the beginning of a saved word
export function createSearchFilter(search) {
  const words = toSearchWords(search).slice(0, 8);
  if (words.length === 0) {
    return null;
  }
  return { $and: words.map((word) => ({ searchWords: { $regex: `^${word}` } })) };
}
