// For pages and lists without content: what belongs here, and how to start
export default function EmptyState({ title, text, action, headingLevel: Heading = "h2" }) {
  return (
    <div className="py-10">
      <Heading className="text-[1.375rem] font-semibold">{title}</Heading>
      <p className="mt-2 max-w-prose text-muted">{text}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
