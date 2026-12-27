import type { NextConfig } from "next";

// The site is a static page in /public (index.html + assets). Next serves it at the root,
// and the routes of the previous site redirect there.
const oldRoutes = ["/research", "/projects", "/experience", "/blog", "/blog/:slug*", "/beyond"];

// Everything the pages need is served from this site, so the browser is told to refuse anything else.
const csp = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", destination: "/index.html" },
        { source: "/art", destination: "/art.html" },
        { source: "/draft", destination: "/draft.html" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async redirects() {
    return oldRoutes.map((source) => ({ source, destination: "/", permanent: false }));
  },
};

export default nextConfig;
