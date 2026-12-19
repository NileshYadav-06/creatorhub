import SocketProvider from "@/components/messages/SocketProvider";
import PhoneNavigation from "@/components/layout/PhoneNavigation";
import PhoneTopBar from "@/components/layout/PhoneTopBar";
import SideNavigation from "@/components/layout/SideNavigation";
import { getCurrentUser } from "@/lib/current-user";

// The frame around every page of the app itself. Visitors see it too,
// on public pages like Explore, but with fewer links.
export default async function AppLayout({ children }) {
  const user = await getCurrentUser();

  const content = (
    <div className="mx-auto min-h-dvh max-w-6xl sm:flex">
      <PhoneTopBar user={user} />
      <SideNavigation user={user} />
      <main id="main" className="w-full max-w-2xl px-4 pb-24 pt-6 sm:px-8 sm:pb-12 sm:pt-8">
        {children}
      </main>
      <PhoneNavigation user={user} />
    </div>
  );
  return user ? <SocketProvider>{content}</SocketProvider> : content;
}
