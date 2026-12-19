"use client";

import Icon from "@/components/ui/Icon";
import { toggleTheme } from "@/lib/theme";

// Both icons are on the page and CSS shows the right one, because the server
// can't know which theme the visitor has.
export default function ThemeToggle() {
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Switch between light and dark theme"
      className="inline-flex size-11 items-center justify-center rounded-control hover:bg-primary-soft"
    >
      <Icon name="moon" className="size-6 dark:hidden" />
      <Icon name="sun" className="hidden size-6 dark:block" />
    </button>
  );
}
