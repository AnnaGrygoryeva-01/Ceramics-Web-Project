import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  devIndicators: false,
  // The shop is the home page. Temporary (307) so browsers don't remember it,
  // in case the home page changes again.
  redirects() {
    return [{ source: "/", destination: "/shop", permanent: false }];
  },
  experimental: {
    agentUpgrade: "security",
  },
};

export default nextConfig;
