// Loads one page of a list, newest first. "cursor" is the id of the last item
// of the page before. We ask for what comes after it, instead of "skip the first
// 20": with skip, a new item would push an old one onto the next page, where
// people would see it twice. MongoDB ids grow with time, so they give the order.
export async function findPage(Model, filter, { cursor, limit }) {
  const conditions = cursor ? { $and: [filter, { _id: { $lt: cursor } }] } : filter;

  // One more than needed shows whether there is another page
  const found = await Model.find(conditions)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .lean();
  const items = found.slice(0, limit);
  return { items, nextCursor: found.length > limit ? items.at(-1)._id : null };
}
