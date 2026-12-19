"use client";

import LoadMore from "@/components/ui/LoadMore";
import { usePagedList } from "@/lib/usePagedList";
import PostCard from "./PostCard";

// "children" is shown when the list is empty. "isAutomatic" loads more while people
// scroll down, for lists that fill a page alone.
export default function PostList({ apiPath, firstPage, hideCommunity, isAutomatic, children }) {
  const list = usePagedList(apiPath, firstPage, "id");

  if (list.isEmpty) {
    return children;
  }
  return (
    <>
      <ul className="space-y-6">
        {list.items.map((post) => (
          <li key={post.id}>
            <PostCard post={post} hideCommunity={hideCommunity} onDeleted={() => list.removeItem(post.id)} />
          </li>
        ))}
      </ul>
      <LoadMore list={list} isAutomatic={isAutomatic} />
    </>
  );
}
