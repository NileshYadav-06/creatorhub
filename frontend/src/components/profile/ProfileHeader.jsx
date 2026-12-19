import Link from "next/link";
import StartChatButton from "@/components/messages/StartChatButton";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import { getMediaUrl } from "@/lib/media";
import BlockMenu from "./BlockMenu";
import FollowButton from "./FollowButton";

// The same time zone for everyone, so the server and the browser agree
const monthFormat = new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" });

export default function ProfileHeader({ profile }) {
  const { username, displayName, bio, website, coverId, avatarId, followerCount, followingCount } = profile;
  const coverUrl = getMediaUrl(coverId);

  return (
    <header>
      <div className="aspect-[3/1] overflow-hidden rounded-panel bg-primary-soft">
        {coverUrl && <img src={coverUrl} alt="" className="size-full object-cover" />}
      </div>

      <div className="flex items-end justify-between gap-3 px-4">
        <div className="-mt-12 rounded-full border-4 border-canvas bg-canvas">
          <Avatar name={displayName} src={getMediaUrl(avatarId)} size="large" />
        </div>
        <div className="flex items-start gap-1 pt-3">
          {profile.isOwn ? (
            <Button href="/settings/profile" variant="secondary">
              Edit profile
            </Button>
          ) : (
            <>
              <BlockMenu username={username} displayName={displayName} />
              <StartChatButton username={username} />
              <FollowButton username={username} displayName={displayName} initialIsFollowing={profile.isFollowing} />
            </>
          )}
        </div>
      </div>

      <div className="mt-3 px-4">
        <h1 className="text-[1.75rem] font-bold wrap-anywhere">{displayName}</h1>
        <p className="text-muted">@{username}</p>
        {bio && <p className="mt-4 max-w-prose whitespace-pre-line wrap-anywhere">{bio}</p>}
        {website && (
          <p className="mt-3">
            {/* nofollow: search engines ignore the link, so spam profiles get nothing from it */}
            <a href={website} rel="nofollow ugc noopener" className="text-primary underline wrap-anywhere">
              {website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
            </a>
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1">
          <CountLink href={`/u/${username}/followers`} count={followerCount} label={followerCount === 1 ? "follower" : "followers"} />
          <CountLink href={`/u/${username}/following`} count={followingCount} label="following" />
          <p className="text-muted">Joined {monthFormat.format(new Date(profile.joinedAt))}</p>
        </div>
      </div>
    </header>
  );
}

function CountLink({ href, count, label }) {
  return (
    <Link href={href} className="text-muted hover:underline">
      <span className="font-semibold text-ink">{count.toLocaleString("en")}</span> {label}
    </Link>
  );
}
