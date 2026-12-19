import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main id="main" className="mx-auto max-w-xl px-4 py-24">
      <EmptyState
        headingLevel="h1"
        title="We can't find this page"
        text="The address may be wrong, or the page was removed."
        action={<Button href="/">Go to the start page</Button>}
      />
    </main>
  );
}
