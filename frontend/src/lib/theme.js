// globals.css has a light and a dark value for every color. Without a choice the
// browser follows the device. A choice is written on the page as
// <html data-theme="dark"> and saved, so layout.jsx can set it on the next visit.

function saveTheme(theme) {
  try {
    if (theme) {
      localStorage.setItem("theme", theme);
    } else {
      localStorage.removeItem("theme");
    }
  } catch {
    // Some browsers block saving. Then the choice lasts until the next reload.
  }
}

// Switches to the other theme. If that is the theme of the device anyway, the
// choice is removed, so the page follows the device again.
export function toggleTheme() {
  const page = document.documentElement;
  const deviceTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  const newTheme = (page.dataset.theme ?? deviceTheme) === "dark" ? "light" : "dark";

  if (newTheme === deviceTheme) {
    delete page.dataset.theme;
    saveTheme(null);
  } else {
    page.dataset.theme = newTheme;
    saveTheme(newTheme);
  }
}
