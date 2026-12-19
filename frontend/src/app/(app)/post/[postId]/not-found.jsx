import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";

// The same for deleted, private and unknown posts, so it doesn't reveal which one it is
export default function PostNotFound() {
  return (
    <EmptyState
      headingLevel="h1"
      title="This post isn't available"
      text="It may have been deleted, or only members of its community can see it."
      action={<Button href="/communities">Find a community</Button>}
    />
  );
}
