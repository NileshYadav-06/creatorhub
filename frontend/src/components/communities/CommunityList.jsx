"use client";

import LoadMore from "@/components/ui/LoadMore";
import { usePagedList } from "@/lib/usePagedList";
import CommunityCard from "./CommunityCard";

export default function CommunityList({ apiPath, firstPage }) {
  const list = usePagedList(apiPath, firstPage, "slug");

  return (
    <>
      <ul className="space-y-7">
        {list.items.map((community) => (
          <li key={community.slug}>
            <CommunityCard community={community} />
          </li>
        ))}
      </ul>
      <LoadMore list={list} />
    </>
  );
}
