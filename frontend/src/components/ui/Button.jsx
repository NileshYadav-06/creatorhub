import Link from "next/link";

const variants = {
  primary: "bg-primary text-on-primary hover:bg-primary-hover",
  secondary: "border border-line-strong bg-surface text-ink hover:bg-primary-soft",
  quiet: "text-ink hover:bg-primary-soft",
  danger: "bg-danger text-on-danger hover:bg-danger-hover",
};

// With "href" it is a link that looks like a button.
// While isLoading, it can't be pressed again, so nothing is sent twice.
export default function Button({ href, variant = "primary", isLoading = false, disabled, className = "", children, ...props }) {
  const classes = `inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-5 font-semibold disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`;

  if (href) {
    return (
      <Link href={href} className={classes} {...props}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" disabled={disabled || isLoading} aria-busy={isLoading || undefined} className={classes} {...props}>
      {isLoading && (
        <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
      )}
      {children}
    </button>
  );
}
