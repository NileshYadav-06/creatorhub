import FollowListPage from "@/components/profile/FollowListPage";

export async function generateMetadata({ params }) {
  return { title: `Followers of @${(await params).username}` };
}

export default async function Page({ params }) {
  return <FollowListPage username={(await params).username} kind="followers" />;
}
