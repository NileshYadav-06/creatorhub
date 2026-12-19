// The main pages of the app. The side navigation shows all of them,
// the bar at the bottom on phones only those with "onPhone".
const navigationItems = [
  { href: "/home", alsoActiveOn: "/following", label: "Home", icon: "home", onPhone: true, needsLogin: true },
  { href: "/explore", alsoActiveOn: "/trending", label: "Explore", icon: "compass", onPhone: true },
  { href: "/search", label: "Search", icon: "search" },
  { href: "/communities", label: "Communities", icon: "people", onPhone: true },
  { href: "/messages", label: "Messages", icon: "message", onPhone: true, needsLogin: true },
  { href: "/notifications", label: "Notifications", icon: "bell", onPhone: true, needsLogin: true },
  { href: "/bookmarks", label: "Saved", icon: "bookmark", needsLogin: true },
];

export function getNavigationItems(user) {
  return navigationItems.filter((item) => user || !item.needsLogin);
}

// "/communities/film" belongs to "/communities", but "/homepage" not to "/home"
export function isActivePage(pathname, { href, alsoActiveOn }) {
  return pathname === href || pathname === alsoActiveOn || pathname.startsWith(`${href}/`);
}
