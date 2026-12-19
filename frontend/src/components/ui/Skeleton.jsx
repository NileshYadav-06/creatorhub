// A grey shape in the place of content that is still loading.
// The list around it should say "Loading" to screen readers.
export default function Skeleton({ className = "h-4 w-full" }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-control bg-line ${className}`} />;
}
