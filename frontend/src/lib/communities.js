// The choices for a community. backend/src/lib/communityOptions.js has the same
// ids, so change both together.
export const categories = {
  art: "Art and design",
  books: "Books and writing",
  food: "Food",
  games: "Games",
  learning: "Learning",
  lifestyle: "Lifestyle",
  music: "Music",
  nature: "Nature",
  photography: "Photo and film",
  sports: "Sports",
  technology: "Technology",
  other: "Everything else",
};

export const hues = {
  moss: "Moss",
  lake: "Lake",
  brick: "Brick",
  marigold: "Marigold",
  plum: "Plum",
  pine: "Pine",
  rose: "Rose",
  slate: "Slate",
};

// "Café & Cameras!" becomes "cafe-cameras"
export function createSlug(name) {
  return name
    .normalize("NFKD") // splits "é" into "e" and its accent
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 30)
    .replace(/^-+|-+$/g, "");
}

function formatCount(count, one, many) {
  return `${count.toLocaleString("en")} ${count === 1 ? one : many}`;
}

export const formatMemberCount = (count) => formatCount(count, "member", "members");
export const formatPostCount = (count) => formatCount(count, "post", "posts");
