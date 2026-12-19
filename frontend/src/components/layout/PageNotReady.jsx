import EmptyState from "@/components/ui/EmptyState";

// A page whose feature is built in a later phase. It says so honestly.
// Delete this component when the last page is done.
export default function PageNotReady({ title, text }) {
  return (
    <>
      <h1 className="text-[1.75rem] font-bold">{title}</h1>
      <EmptyState title="This page isn't built yet" text={text} />
    </>
  );
}
