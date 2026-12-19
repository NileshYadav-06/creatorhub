// Where the Express API runs. Only the Next.js server uses this value;
// the browser always talks to Next.js at /api/...
const backendUrl = process.env.BACKEND_URL || "http://localhost:4100";

// Extra protection that browsers offer, for all our pages. (Express adds its
// own headers to everything under /api.)
const securityHeaders = [
  // Nobody may show our pages inside their own website (clickjacking), and
  // forms and links on our pages can't be redirected to a strange address
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'",
  },
  { key: "X-Frame-Options", value: "DENY" },
  // The browser must not guess the type of a file
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Other websites don't learn which page a visitor came from
  { key: "Referrer-Policy", value: "same-origin" },
  // We never need these, so no script can ask for them
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Don't advertise which software and version we use
  poweredByHeader: false,

  // Both options stop Next.js from creating an AGENTS.md file. We have our own CLAUDE.md.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    // Because of proxy.js, Next.js cuts every request at 10 MB, which would break
    // videos. A bit more than MAX_VIDEO_MB in the backend, which checks the real limit.
    proxyClientMaxBodySize: "70mb",
    // Next.js gives up when Express needs more than 30 seconds
    proxyTimeout: 5 * 60_000,
  },

  // Hide the small development badge, because it covers our navigation on phones.
  // Errors are still shown.
  devIndicators: false,

  async headers() {
    return [{ source: "/((?!api/).*)", headers: securityHeaders }];
  },

  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },

  // Forward every /api request to Express. To the browser, the frontend and the
  // API look like one website, which keeps login cookies simple and avoids CORS.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${backendUrl}/api/:path*` }];
  },
};

export default nextConfig;
