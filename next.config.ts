import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["youtube-dl-exec"],
  outputFileTracingIncludes: {
    "/api/extract": ["./node_modules/youtube-dl-exec/bin/yt-dlp_linux"],
  },
};

export default nextConfig;
