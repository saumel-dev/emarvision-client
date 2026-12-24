import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.js");

const mpgsOrigin = (() => {
  try {
    const url = new URL(process.env.MPGS_API_BASE_URL || "");
    return url.protocol === "https:" && url.pathname === "/" ? url.origin : "";
  } catch {
    return "";
  }
})();

/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          {
            key: "Content-Security-Policy-Report-Only",
            value: `default-src 'self'; script-src 'self' 'unsafe-inline' ${mpgsOrigin}; img-src 'self' data: https://res.cloudinary.com; style-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src 'self' ${mpgsOrigin}; frame-src ${mpgsOrigin || "'none'"}; frame-ancestors 'none'; base-uri 'self'; form-action 'self' ${mpgsOrigin}`,
          },
        ],
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
  experimental: {
    agentFeedback: true,
    // Keep production builds stable on memory-constrained environments.
    cpus: 1,
  },
  cacheComponents: false,
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
