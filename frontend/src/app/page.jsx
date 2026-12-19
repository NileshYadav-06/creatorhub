import CommunityDrawer from "@/components/landing/CommunityDrawer";
import Logo from "@/components/layout/Logo";
import ThemeToggle from "@/components/layout/ThemeToggle";
import Button from "@/components/ui/Button";

const features = [
  {
    title: "Communities",
    text: "Start one around anything, public or private. You set the rules, choose moderators and decide who joins a private one.",
  },
  {
    title: "Creator profiles",
    text: "One page for everything you make. People can follow you, so your next post reaches them wherever you publish it.",
  },
  {
    title: "Posts",
    text: "Share text, photos or a video, in a community or on your own profile. Comments and replies stay with the post.",
  },
  {
    title: "Conversations",
    text: "Continue in private when a comment thread is not the right place. Messages arrive live and are still there tomorrow.",
  },
];

export default function LandingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8">
      <header className="flex items-center justify-between py-4">
        <Logo />
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Button href="/login" variant="quiet" className="px-4">
            Log in
          </Button>
        </div>
      </header>

      <main id="main">
        <section className="grid items-center gap-12 pb-20 pt-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pb-28 lg:pt-20">
          <div>
            {/* Each sentence has its own line. The size makes the longest one fit on a phone. */}
            <h1 className="text-[clamp(1.75rem,9vw,3.25rem)] font-extrabold leading-[1.08] tracking-tight">
              <span className="block">Find your people.</span> <span className="block">Share what you make.</span>{" "}
              <span className="block">Keep talking.</span>
            </h1>
            <p className="mt-6 max-w-[34rem] text-lg text-muted">
              CreatorHub brings communities, creator profiles and live conversations together in one place.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button href="/register">Create account</Button>
              <Button href="/explore" variant="secondary">
                Look around
              </Button>
            </div>
            <p className="mt-4 text-sm text-muted">Still being built. Profiles, communities, posts, search and messages work. Notifications come next.</p>
          </div>
          <CommunityDrawer />
        </section>

        <section aria-labelledby="features" className="border-t border-line py-16 lg:py-24">
          <h2 id="features" className="max-w-xl text-[clamp(1.75rem,4vw,2.5rem)] font-bold">
            What you&apos;ll be able to do
          </h2>
          <dl className="mt-10 grid gap-x-16 gap-y-10 sm:grid-cols-2">
            {features.map(({ title, text }) => (
              <div key={title}>
                <dt className="font-display text-[1.375rem] font-semibold">{title}</dt>
                <dd className="mt-2 max-w-prose text-muted">{text}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      <footer className="border-t border-line py-8 text-sm text-muted">
        CreatorHub is a portfolio project. It has no ads and nothing to pay for.
      </footer>
    </div>
  );
}
