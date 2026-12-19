import { getSuggestions, search } from '../services/search.service.js';
import { getTrending } from '../services/trending.service.js';

export async function showResults(req, res) {
  res.json(await search(req.user, req.filters));
}

export async function showSuggestions(req, res) {
  res.json(await getSuggestions(req.user, req.filters.q));
}

export async function showTrending(req, res) {
  res.json(await getTrending(req.user, req.filters));
}
