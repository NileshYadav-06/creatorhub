import { Atkinson_Hyperlegible_Next, Gabarito } from "next/font/google";
import "./globals.css";

// next/font downloads the fonts once and serves them from our own app,
// so the browser of a visitor never contacts Google.
const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  variable: "--font-atkinson",
  // Next.js has no size data for this font yet, so it can't create a matching fallback
  adjustFontFallback: false,
});
const gabarito = Gabarito({ subsets: ["latin"], variable: "--font-gabarito" });

export const metadata = {
  // Pages set only their own name: "Explore" becomes "Explore – CreatorHub"
  title: { default: "CreatorHub – Find your people", template: "%s – CreatorHub" },
  description: "Find your people, share what you create, and keep the conversation going.",
};

// Sets the saved theme before the page is drawn. Without this, people who chose
// dark would see a white flash on every reload. See lib/theme.js.
const themeScript = `
  try {
    const theme = localStorage.getItem("theme");
    if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
  } catch {}
`;

export default function RootLayout({ children }) {
  return (
    // suppressHydrationWarning: the script may add data-theme, which the server doesn't know
    <html lang="en" className={`${atkinson.variable} ${gabarito.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-surface focus:px-4 focus:py-2"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
