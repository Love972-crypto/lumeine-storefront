import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next treats localhost and its numeric loopback alias as different dev origins.
  // Keep both local entry points hydrated without admitting arbitrary network origins.
  allowedDevOrigins: ["localhost", "127.0.0.1"],
  poweredByHeader: false,
};

export default nextConfig;
