const steps = [
  { seconds: 60, unit: "minute" },
  { seconds: 60 * 60, unit: "hour" },
  { seconds: 24 * 60 * 60, unit: "day" },
];
const relativeFormat = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" });
const exactFormat = new Intl.DateTimeFormat("en", { dateStyle: "long", timeStyle: "short" });

// "5 minutes ago", and from 7 days on "Dec 20, 2026"
function formatTime(date, now) {
  const seconds = (now - date) / 1000;
  if (seconds < 60) {
    return "just now";
  }
  const step = steps.findLast((candidate) => seconds >= candidate.seconds);
  const count = Math.floor(seconds / step.seconds);
  return step.unit === "day" && count >= 7 ? dateFormat.format(date) : relativeFormat.format(-count, step.unit);
}

// suppressHydrationWarning: the server draws the page a moment earlier than the
// browser, and can be in another time zone. The browser's text wins.
export default function RelativeTime({ value }) {
  const date = new Date(value);
  return (
    <time dateTime={value} title={exactFormat.format(date)} suppressHydrationWarning>
      {formatTime(date, Date.now())}
    </time>
  );
}
