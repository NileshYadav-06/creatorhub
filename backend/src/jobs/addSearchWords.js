import { toSearchWords } from '../lib/searchWords.js';
import { Community } from '../models/Community.js';
import { Post } from '../models/Post.js';
import { User } from '../models/User.js';

async function addWords(Model, getTexts) {
  const records = await Model.find({ searchWords: { $exists: false } }).lean();
  for (const record of records) {
    await Model.updateOne({ _id: record._id }, { searchWords: toSearchWords(...getTexts(record)) });
  }
}

// Adds search words to records that were created before the search existed
export async function addSearchWords() {
  await addWords(User, (user) => [user.username, user.displayName]);
  await addWords(Community, (community) => [community.name, community.description]);
  await addWords(Post, (post) => [post.text, ...post.tags]);
}
