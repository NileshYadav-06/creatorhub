const sizes = {
  small: "size-8 text-sm",
  medium: "size-11 text-base",
  large: "size-24 text-3xl",
};

// "Maya Okafor" becomes "MO". Array.from keeps letters like "É" or emoji whole.
function getInitials(name) {
  const words = name.trim().split(/\s+/);
  const chosen = words.length > 1 ? [words[0], words.at(-1)] : words;
  return chosen.map((word) => Array.from(word)[0] ?? "").join("").toUpperCase();
}

// The name always stands next to the avatar, so screen readers can skip it
export default function Avatar({ name, src, size = "medium" }) {
  const classes = `shrink-0 rounded-full ${sizes[size]}`;

  if (src) {
    // Pictures come from our private media endpoint, which next/image can't read
    return <img src={src} alt="" className={`object-cover ${classes}`} />;
  }
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center bg-primary-soft font-display font-semibold text-primary ${classes}`}
    >
      {getInitials(name)}
    </span>
  );
}
