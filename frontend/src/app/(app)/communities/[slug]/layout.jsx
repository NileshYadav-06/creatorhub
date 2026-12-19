import CommunityHeader from "@/components/communities/CommunityHeader";
import { getCurrentUser } from "@/lib/current-user";
import { getCommunity } from "@/lib/community-data";

export default async function CommunityLayout({ params, children }) {
  const community = await getCommunity((await params).slug);
  const user = await getCurrentUser();

  return (
    <>
      <CommunityHeader community={community} isLoggedIn={user !== null} />
      {children}
    </>
  );
}
