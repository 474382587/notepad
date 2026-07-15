import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@excalidraw/excalidraw"],
  serverExternalPackages: ["better-sqlite3", "@prisma/adapter-better-sqlite3"],
  async headers() {
    const origins = process.env.EMBED_ALLOWED_ORIGINS || "*";
    return [
      {
        source: "/embed/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value:
              origins === "*"
                ? "frame-ancestors *"
                : `frame-ancestors 'self' ${origins.split(",").map((o) => o.trim()).join(" ")}`,
          },
        ],
      },
    ];
  },
};

export default nextConfig;
