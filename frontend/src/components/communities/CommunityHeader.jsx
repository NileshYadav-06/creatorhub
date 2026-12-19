import Avatar from "@/components/ui/Avatar";
import Icon from "@/components/ui/Icon";
import { formatMemberCount, formatPostCount } from "@/lib/communities";
import { canModerate, isOwner } from "@/lib/community-data";
import { getMediaUrl } from "@/lib/media";
import CommunityNavigation from "./CommunityNavigation";
import MembershipButton from "./MembershipButton";

// The top of every page of a community. The name is written on the colored tab,
// like on every post of this community.
export default function CommunityHeader({ community, isLoggedIn }) {
  const { slug, name, hue, description, visibility, status, coverId, avatarId, memberCount, postCount, membership } = community;
  const coverUrl = getMediaUrl(coverId);
  const basePath = `/communities/${slug}`;

  const pages = [
    { href: basePath, label: "Posts" },
    { href: `${basePath}/about`, label: "About" },
    { href: `${basePath}/members`, label: "Members" },
  ];
  if (canModerate(community) && (visibility === "private" || community.openRequestCount > 0)) {
    pages.push({ href: `${basePath}/requests`, label: "Requests", count: community.openRequestCount });
  }
  if (isOwner(community)) {
    pages.push({ href: `${basePath}/settings`, label: "Settings" });
  }

  return (
    <header data-hue={hue}>
      <div className="flex pl-4">
        <h1 className="rounded-t-[10px] bg-hue px-5 pb-2 pt-2.5 text-[1.5rem] font-bold text-on-hue wrap-anywhere">{name}</h1>
      </div>
      <div className="overflow-hidden rounded-panel border border-t-8 border-line border-t-hue bg-surface">
        {coverUrl && <img src={coverUrl} alt="" className="aspect-[3/1] w-full object-cover" />}
        <div className="flex flex-wrap items-start gap-4 p-4 sm:p-5">
          {avatarId && <Avatar name={name} src={getMediaUrl(avatarId)} size="medium" />}
          <div className="min-w-48 flex-1">
            <p className="line-clamp-3 wrap-anywhere">{description}</p>
            <p className="mt-2 flex flex-wrap gap-x-4 text-sm text-muted">
              <span>{formatMemberCount(memberCount)}</span>
              <span>{formatPostCount(postCount)}</span>
              {visibility === "private" && (
                <span className="inline-flex items-center gap-1">
                  <Icon name="lock" className="size-4" /> Private
                </span>
              )}
            </p>
          </div>
          <MembershipButton
            key={`${membership?.status}-${membership?.role}`}
            slug={slug}
            name={name}
            isPrivate={visibility === "private"}
            isArchived={status === "archived"}
            membership={membership}
            isLoggedIn={isLoggedIn}
          />
        </div>
      </div>
      {status === "archived" && (
        <p className="mt-4 rounded-control bg-primary-soft px-4 py-3">This community is archived. It can be read, but not changed.</p>
      )}
      <CommunityNavigation pages={pages} />
    </header>
  );
}
