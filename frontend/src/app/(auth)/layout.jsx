import { redirect } from "next/navigation";
import Logo from "@/components/layout/Logo";
import ThemeToggle from "@/components/layout/ThemeToggle";
import { getCurrentUser } from "@/lib/current-user";

export default async function AuthLayout({ children }) {
  if (await getCurrentUser()) {
    redirect("/home");
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8">
      <header className="flex items-center justify-between py-4">
        <Logo />
        <ThemeToggle />
      </header>
      <main id="main" className="mx-auto max-w-md pb-16 pt-6 sm:pt-12">
        {children}
      </main>
    </div>
  );
}
