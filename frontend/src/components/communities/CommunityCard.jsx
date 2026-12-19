import Link from "next/link";
import CommunityTab from "@/components/ui/CommunityTab";
import Icon from "@/components/ui/Icon";
import { categories, formatMemberCount, formatPostCount } from "@/lib/communities";

const membershipNotes = { owner: "You own this", moderator: "You're a moderator", member: "You're a member" };

// One community in a list: the card under its colored tab
export default function CommunityCard({ community }) {
  const { slug, name, hue, description, category, memberCount, postCount, visibility, status, membership } = community;
  const note = membership?.status === "active" && membershipNotes[membership.role];

  return (
    <article data-hue={hue}>
      <h3 className="flex pl-3 leading-normal">
        <CommunityTab name={name} hue={hue} href={`/communities/${slug}`} />
      </h3>
      <Link
        href={`/communities/${slug}`}
        tabIndex={-1}
        aria-hidden="true"
        className="block rounded-panel border border-t-4 border-line border-t-hue bg-surface p-4 hover:bg-hue-soft"
      >
        <p className="line-clamp-2 wrap-anywhere">{description}</p>
      </Link>
      <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 pl-3 text-sm text-muted">
        {visibility === "private" && (
          <span className="inline-flex items-center gap-1">
            <Icon name="lock" className="size-4" /> Private
          </span>
        )}
        {status === "archived" && <span>Archived</span>}
        <span>{formatMemberCount(memberCount)}</span>
        <span>{formatPostCount(postCount)}</span>
        <span>{categories[category]}</span>
        {note && <span className="font-semibold text-ink">{note}</span>}
      </p>
    </article>
  );
}
