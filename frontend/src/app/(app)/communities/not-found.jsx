import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";

export default function CommunityNotFound() {
  return (
    <EmptyState
      headingLevel="h1"
      title="This community doesn't exist"
      text="The address may be wrong, or the community was deleted."
      action={<Button href="/communities">Find a community</Button>}
    />
  );
}
