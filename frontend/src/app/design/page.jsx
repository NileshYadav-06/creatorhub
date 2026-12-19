import { notFound } from "next/navigation";
import Logo from "@/components/layout/Logo";
import ThemeToggle from "@/components/layout/ThemeToggle";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import CommunityTab from "@/components/ui/CommunityTab";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import Skeleton from "@/components/ui/Skeleton";
import TextField from "@/components/ui/TextField";
import ApiStatus from "./ApiStatus";

export const metadata = { title: "Design system" };

// Full class names, because Tailwind only finds classes that are written out
const colors = [
  ["canvas", "bg-canvas"],
  ["surface", "bg-surface"],
  ["ink", "bg-ink"],
  ["muted", "bg-muted"],
  ["line", "bg-line"],
  ["line-strong", "bg-line-strong"],
  ["primary", "bg-primary"],
  ["primary-soft", "bg-primary-soft"],
  ["signal", "bg-signal"],
  ["danger", "bg-danger"],
  ["success", "bg-success"],
];
const hues = ["moss", "lake", "brick", "marigold", "plum", "pine", "rose", "slate"];
const icons = ["home", "compass", "search", "people", "message", "bell", "heart", "bookmark", "login", "plus", "more", "lock", "sun", "moon"];

function Section({ title, children }) {
  return (
    <section className="border-t border-line py-10">
      <h2 className="mb-6 text-[1.375rem] font-semibold">{title}</h2>
      {children}
    </section>
  );
}

// Shows every token and component in one place. Only during development.
export default function DesignPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 sm:px-8">
      <header className="flex items-center justify-between py-4">
        <Logo />
        <ThemeToggle />
      </header>
      <main id="main">
        <h1 className="py-8 text-[1.75rem] font-bold">Design system</h1>

        <Section title="Connection to the API">
          <ApiStatus />
        </Section>

        <Section title="Colors">
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {colors.map(([name, className]) => (
              <li key={name}>
                <div className={`h-16 rounded-control border border-line ${className}`} />
                <p className="mt-1.5 text-sm">{name}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Community tabs">
          <ul className="grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
            {hues.map((hue) => (
              <li key={hue} data-hue={hue} className="min-w-0">
                <div className="flex pl-3">
                  <CommunityTab name={hue} hue={hue} />
                </div>
                <div className="rounded-panel border border-t-4 border-line border-t-hue bg-surface p-4">
                  <p className="rounded-control bg-hue-soft px-3 py-2 text-sm">Soft background</p>
                </div>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Type">
          <div className="space-y-4">
            <p className="font-display text-[2.5rem] font-extrabold leading-tight">Headline in Gabarito</p>
            <p className="font-display text-[1.75rem] font-bold">Page title</p>
            <p className="font-display text-[1.375rem] font-semibold">Section title</p>
            <p className="text-lg">Lead text in Atkinson Hyperlegible Next</p>
            <p>Body text. Usernames stay easy to tell apart: Il1 and O0.</p>
            <p className="text-sm text-muted">Small, secondary text</p>
          </div>
        </Section>

        <Section title="Buttons">
          <div className="flex flex-wrap gap-3">
            <Button>Publish post</Button>
            <Button variant="secondary">Follow</Button>
            <Button variant="quiet">Cancel</Button>
            <Button variant="danger">Delete post</Button>
            <Button isLoading>Publishing</Button>
            <Button disabled>Not possible</Button>
          </div>
        </Section>

        <Section title="Text fields">
          <div className="grid gap-6 sm:grid-cols-2">
            <TextField label="Username" hint="3 to 20 letters, numbers or _" placeholder="maya_makes" />
            <TextField
              label="Email"
              type="email"
              defaultValue="maya@"
              error="Enter a complete email address, like name@example.com"
            />
          </div>
        </Section>

        <Section title="Avatars and icons">
          <div className="flex flex-wrap items-center gap-4">
            <Avatar name="Maya Okafor" size="small" />
            <Avatar name="Maya Okafor" />
            <Avatar name="Maya Okafor" size="large" />
            {icons.map((name) => (
              <Icon key={name} name={name} />
            ))}
          </div>
        </Section>

        <Section title="Loading and empty">
          <div className="grid gap-8 sm:grid-cols-2">
            <div className="space-y-3">
              <Skeleton className="h-5 w-2/5" />
              <Skeleton />
              <Skeleton className="h-4 w-4/5" />
            </div>
            <EmptyState
              headingLevel="h3"
              title="No saved posts yet"
              text="Use the bookmark on a post to keep it here."
              action={<Button href="/explore">Explore posts</Button>}
            />
          </div>
        </Section>
      </main>
    </div>
  );
}
