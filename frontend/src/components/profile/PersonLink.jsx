import Link from "next/link";
import Avatar from "@/components/ui/Avatar";
import { getMediaUrl } from "@/lib/media";

// Picture, name and username of one person, as a link to the profile.
// "className" can give it a smallest width, so that buttons next to it move to
// a new line on phones.
export default function PersonLink({ person, note, className = "min-w-0" }) {
  return (
    <Link href={`/u/${person.username}`} className={`group flex flex-1 items-center gap-3 rounded-control ${className}`}>
      <Avatar name={person.displayName} src={getMediaUrl(person.avatarId)} />
      <span className="min-w-0">
        <span className="block truncate font-semibold group-hover:underline">{person.displayName}</span>
        <span className="block truncate text-sm text-muted">
          @{person.username}
          {note && `, ${note}`}
        </span>
      </span>
    </Link>
  );
}
