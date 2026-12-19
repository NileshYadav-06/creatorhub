import EmptyState from "@/components/ui/EmptyState";

// Like app/not-found.jsx, but inside the navigation of the app
export default function AppNotFound() {
  return (
    <EmptyState
      headingLevel="h1"
      title="We can't find this page"
      text="The address may be wrong, or the page was removed."
    />
  );
}
