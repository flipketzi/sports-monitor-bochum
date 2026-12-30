import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cheerio wird nur serverseitig genutzt und nicht gebündelt.
  serverExternalPackages: ["cheerio"],
  poweredByHeader: false,
};

export default nextConfig;
