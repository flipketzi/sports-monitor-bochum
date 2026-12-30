import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cheerio wird nur serverseitig genutzt und nicht gebündelt.
  serverExternalPackages: ["cheerio"],
  poweredByHeader: false,
  // Für das Docker-Image: eigenständiger Server ohne komplette node_modules.
  // Lokal (`npm start`, Tennis-starten.cmd) bleibt alles wie gehabt.
  ...(process.env.SPORTS_MONITOR_STANDALONE === "1" ? { output: "standalone" as const } : {}),
};

export default nextConfig;
