import type { NextConfig } from "next";

const embeddedReleaseCommit = process.env.RELEASE_COMMIT?.trim() || "working-tree";
const embeddedBuildId = process.env.LUMEINE_BUILD_ID?.trim() || "working-tree";

const nextConfig: NextConfig = {
  // These derived names are compiled into the artifact by Next/vinext. Runtime
  // RELEASE_COMMIT/LUMEINE_BUILD_ID values therefore cannot make a stale build
  // report the identity of a newer candidate.
  env: {
    LUMEINE_EMBEDDED_RELEASE_COMMIT: embeddedReleaseCommit,
    LUMEINE_EMBEDDED_BUILD_ID: embeddedBuildId,
  },
};

export default nextConfig;
