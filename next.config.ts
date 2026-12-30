import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: { formats: ["image/webp"], qualities: [75, 88] },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
