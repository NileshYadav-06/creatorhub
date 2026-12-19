import Link from "next/link";
import { getMediaUrl } from "@/lib/media";

// People who can't see the picture should at least know that there is one
function getAltText({ altText }, authorName) {
  return altText || `Picture by ${authorName}, without a description`;
}

// The video or the pictures of a post. "isFull" shows whole pictures one below the
// other, for the page of the post. Otherwise several pictures become a small grid,
// and each one is a link to the post.
export default function PostMedia({ media, postPath, authorName, isFull }) {
  const [first] = media;

  if (first.kind === "video") {
    return (
      <video
        src={getMediaUrl(first.id)}
        controls
        playsInline
        preload="metadata"
        aria-label={first.altText || `Video by ${authorName}, without a description`}
        style={{ aspectRatio: `${first.width} / ${first.height}` }}
        className="mx-auto max-h-[75vh] max-w-full rounded-control bg-primary-soft"
      />
    );
  }

  if (isFull) {
    return (
      <div className="space-y-3">
        {media.map((item) => (
          <img
            key={item.id}
            src={getMediaUrl(item.id)}
            alt={getAltText(item, authorName)}
            width={item.width}
            height={item.height}
            className="mx-auto h-auto max-h-[85vh] w-auto max-w-full rounded-control bg-primary-soft"
          />
        ))}
      </div>
    );
  }

  const isSingle = media.length === 1;
  return (
    <div className={`grid gap-1.5 overflow-hidden rounded-control ${isSingle ? "" : "grid-cols-2"}`}>
      {media.map((item, index) => {
        // Three pictures: the first one gets the whole row
        const isWide = media.length === 3 && index === 0;
        return (
          <Link key={item.id} href={postPath} className={`-outline-offset-3 ${isWide ? "col-span-2" : ""}`}>
            <img
              src={getMediaUrl(item.id)}
              alt={getAltText(item, authorName)}
              width={item.width}
              height={item.height}
              loading="lazy"
              className={`w-full bg-primary-soft object-cover ${
                isSingle ? "h-auto max-h-[32rem]" : isWide ? "aspect-[2/1]" : "aspect-square"
              }`}
            />
          </Link>
        );
      })}
    </div>
  );
}
