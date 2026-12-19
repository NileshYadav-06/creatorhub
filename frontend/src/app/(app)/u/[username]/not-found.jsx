import EmptyState from "@/components/ui/EmptyState";

// Also shown for blocks. It must not say more than for an unknown name.
export default function ProfileNotFound() {
  return (
    <EmptyState
      headingLevel="h1"
      title="This profile isn't available"
      text="The address may be wrong, or the account no longer exists."
    />
  );
}
