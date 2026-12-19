import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchFromApi } from "@/lib/server-api";
import PeopleList from "./PeopleList";

const texts = {
  followers: { title: "Followers", emptyTitle: "No followers yet", emptyText: "People who follow this profile appear here." },
  following: { title: "Following", emptyTitle: "Not following anyone yet", emptyText: "Profiles this person follows appear here." },
};

// The pages /u/maya/followers and /u/maya/following. "kind" is one of the keys above.
export default async function FollowListPage({ username, kind }) {
  const apiPath = `/users/${encodeURIComponent(username)}/${kind}`;
  const firstPage = await fetchFromApi(apiPath);
  if (!firstPage) {
    notFound();
  }

  const { title, emptyTitle, emptyText } = texts[kind];
  return (
    <>
      <Link href={`/u/${username}`} className="text-primary hover:underline">
        Back to @{username}
      </Link>
      <h1 className="mb-2 mt-3 text-[1.75rem] font-bold">{title}</h1>
      <PeopleList apiPath={apiPath} firstPage={firstPage} emptyTitle={emptyTitle} emptyText={emptyText} />
    </>
  );
}
