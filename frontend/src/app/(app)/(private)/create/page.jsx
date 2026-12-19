import PostForm from "@/components/posts/PostForm";
import { getCurrentUser } from "@/lib/current-user";
import { fetchFromApi } from "@/lib/server-api";

export const metadata = { title: "New post" };

// ?community=film-cameras chooses a community, for the button on its page
export default async function CreatePage({ searchParams }) {
  const { community } = await searchParams;
  const user = await getCurrentUser();
  // The 50 that were joined last
  const own = user && (await fetchFromApi(`/users/${user.username}/communities?limit=50`));
  const communities = (own?.items ?? []).filter(({ status }) => status === "active");
  const isMember = communities.some(({ slug }) => slug === community);

  return (
    <>
      <h1 className="mb-6 text-[1.75rem] font-bold">New post</h1>
      <PostForm
        communities={communities.map(({ slug, name }) => ({ slug, name }))}
        defaultCommunity={isMember ? community : ""}
      />
    </>
  );
}
