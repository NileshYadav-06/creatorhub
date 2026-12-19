import FollowListPage from "@/components/profile/FollowListPage";

export async function generateMetadata({ params }) {
  return { title: `Followed by @${(await params).username}` };
}

export default async function Page({ params }) {
  return <FollowListPage username={(await params).username} kind="following" />;
}
