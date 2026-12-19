import { AppError } from './errors.js';

// Loads one page of a list. "cursor" stands for the last item of the page
// before. We ask for what comes after it, instead of "skip the first 20": with
// skip, a new item would push an old one onto the next page, where people would
// see it twice.
//
// Newest first: MongoDB ids grow with time, so the id alone gives the order, and
// the cursor is an id.
// With sortBy, for example "memberCount": highest number first. Many items can
// have the same number, so the id decides between them. The cursor has both:
// "12_6b26ffed581aef4baf5de62d".
export async function findPage(Model, filter, { cursor, limit, sortBy }) {
  const conditions = cursor ? { $and: [filter, comesAfter(cursor, sortBy)] } : filter;
  const order = sortBy ? { [sortBy]: -1, _id: -1 } : { _id: -1 };

  // One more than needed shows whether there is another page
  const found = await Model.find(conditions)
    .sort(order)
    .limit(limit + 1)
    .lean();
  const items = found.slice(0, limit);
  return { items, nextCursor: found.length > limit ? createCursor(items.at(-1), sortBy) : null };
}

function createCursor(item, sortBy) {
  return sortBy ? `${item[sortBy]}_${item._id}` : String(item._id);
}

function comesAfter(cursor, sortBy) {
  const parts = cursor.split('_');
  const id = parts.pop();

  // A cursor of one sort order doesn't work for another one
  if (Boolean(sortBy) !== (parts.length === 1)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'This address is not valid.', { cursor: 'Load the list again.' });
  }
  if (!sortBy) {
    return { _id: { $lt: id } };
  }
  const value = Number(parts[0]);
  return { $or: [{ [sortBy]: { $lt: value } }, { [sortBy]: value, _id: { $lt: id } }] };
}
