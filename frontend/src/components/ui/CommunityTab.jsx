import Link from "next/link";

// The colored tab above a post. It shows which community the post belongs to.
// hue is one of the community colors in globals.css, for example "moss".
export default function CommunityTab({ name, hue, href }) {
  const classes =
    "inline-flex max-w-full items-center rounded-t-control bg-hue px-3.5 py-1.5 font-display text-sm font-semibold text-on-hue";
  const label = <span className="truncate">{name}</span>;

  return href ? (
    <Link href={href} data-hue={hue} className={`${classes} hover:underline`}>
      {label}
    </Link>
  ) : (
    <span data-hue={hue} className={classes}>
      {label}
    </span>
  );
}
