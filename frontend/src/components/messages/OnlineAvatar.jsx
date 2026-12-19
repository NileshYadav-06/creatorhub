import Avatar from "@/components/ui/Avatar";
import { getMediaUrl } from "@/lib/media";

// "user" is null if the account is suspended or deleted
export default function OnlineAvatar({ user, isOnline }) {
  return (
    <span className="relative shrink-0">
      <Avatar name={user?.displayName ?? "?"} src={getMediaUrl(user?.avatarId)} />
      {isOnline && (
        <span className="absolute bottom-0 right-0 size-3.5 rounded-full border-2 border-surface bg-success">
          <span className="sr-only">Online</span>
        </span>
      )}
    </span>
  );
}
