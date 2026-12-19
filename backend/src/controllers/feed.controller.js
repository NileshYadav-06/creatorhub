import { getFeed } from '../services/feed.service.js';

// name: "home", "following" or "explore"
export function showFeed(name) {
  return async (req, res) => {
    res.json(await getFeed(name, req.user, req.filters));
  };
}
