import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // The folder above has its own package-lock.json; this app's root is here.
  turbopack: { root: process.cwd() },
  serverExternalPackages: ["postgres", "pdfjs-dist", "@napi-rs/canvas"],
  poweredByHeader: false,
  experimental: {
    // PDF uploads go through server actions.
    serverActions: { bodySizeLimit: "101mb" },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
          // Browsers that saw the site once never reach it over plain http again.
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
