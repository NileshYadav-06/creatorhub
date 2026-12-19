// The last searches are saved only in this browser
const STORAGE_KEY = "recentSearches";
const MAX_SEARCHES = 5;

export function getRecentSearches() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
  } catch {
    return [];
  }
}

export function addRecentSearch(text) {
  const others = getRecentSearches().filter((item) => item !== text);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([text, ...others].slice(0, MAX_SEARCHES)));
  } catch {
    // Saving is blocked in this browser
  }
}

export function clearRecentSearches() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Saving is blocked in this browser
  }
}
