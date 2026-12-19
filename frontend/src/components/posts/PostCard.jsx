import Link from "next/link";
import Avatar from "@/components/ui/Avatar";
import CommunityTab from "@/components/ui/CommunityTab";
import Icon from "@/components/ui/Icon";
import RelativeTime from "@/components/ui/RelativeTime";
import { getMediaUrl } from "@/lib/media";
import PostActions from "./PostActions";
import PostMedia from "./PostMedia";
import PostMenu from "./PostMenu";

// In lists, longer texts are cut and get a "Read more" link
const LONG_TEXT = 600;
const MANY_LINES = 12;

function isLong(text) {
  return text.length > LONG_TEXT || text.split("\n").length > MANY_LINES;
}

// One post, under the colored tab of its community. "isFull" is for the page of the
// post. "hideCommunity" is for the page of a community, where all tabs would be
// the same.
export default function PostCard({ post, isFull = false, hideCommunity = false, onDeleted }) {
  const { id, author, community, text, tags, media, visibility, createdAt, editedAt, isOwn } = post;
  const postPath = `/post/${id}`;
  const authorPath = `/u/${author.username}`;
  const hasTab = community && !hideCommunity;
  const isCut = !isFull && isLong(text);

  return (
    <article data-hue={hasTab ? community.hue : undefined} aria-label={`Post by ${author.displayName}`}>
      {hasTab && (
        <div className="flex pl-3">
          <CommunityTab name={community.name} hue={community.hue} href={`/communities/${community.slug}`} />
        </div>
      )}
      <div className={`rounded-panel border border-line bg-surface p-4 sm:p-5 ${hasTab ? "border-t-4 border-t-hue" : ""}`}>
        <header className="flex items-start gap-3">
          <Link href={authorPath} tabIndex={-1} aria-hidden="true" className="rounded-full">
            <Avatar name={author.displayName} src={getMediaUrl(author.avatarId)} />
          </Link>
          <div className="min-w-0 flex-1">
            <Link href={authorPath} className="block truncate font-semibold hover:underline">
              {author.displayName}
            </Link>
            <p className="flex flex-wrap gap-x-3 text-sm text-muted">
              <Link href={postPath} className="hover:underline">
                <RelativeTime value={createdAt} />
              </Link>
              {editedAt && <span>Edited</span>}
              {visibility === "community" && (
                <span className="inline-flex items-center gap-1">
                  <Icon name="lock" className="size-4" /> Members only
                </span>
              )}
            </p>
          </div>
          <PostMenu
            postId={id}
            isOwn={isOwn}
            onDeleted={onDeleted}
            pathAfterDelete={community ? `/communities/${community.slug}` : authorPath}
          />
        </header>

        {text && (
          <p className={`mt-3 whitespace-pre-line wrap-anywhere ${isFull ? "text-lg" : ""} ${isCut ? "line-clamp-[12]" : ""}`}>
            {text}
          </p>
        )}
        {isCut && (
          <Link href={postPath} className="mt-1 inline-block text-primary underline">
            Read more
          </Link>
        )}
        {media.length > 0 && (
          <div className="mt-4">
            <PostMedia media={media} postPath={postPath} authorName={author.displayName} isFull={isFull} />
          </div>
        )}
        {tags.length > 0 && (
          <ul aria-label="Tags" className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted">
            {tags.map((tag) => (
              <li key={tag} className="wrap-anywhere">
                <Link href={`/search?${new URLSearchParams({ q: tag, type: "posts" })}`} className="hover:underline">
                  #{tag}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <PostActions post={post} />
      </div>
    </article>
  );
}
