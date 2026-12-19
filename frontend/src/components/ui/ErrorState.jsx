import Button from "./Button";

// role="alert" makes screen readers read it at once
export default function ErrorState({ title, text, onRetry }) {
  return (
    <div role="alert" className="rounded-panel border border-danger bg-surface p-5">
      <p className="font-display text-lg font-semibold">{title}</p>
      <p className="mt-1 text-muted">{text}</p>
      {onRetry && (
        <Button variant="secondary" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
