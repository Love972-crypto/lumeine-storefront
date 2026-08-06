import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isLocalNetworkHostname, resolveAdminApiBase } from "./admin-api.js";

describe("admin API origin resolution", () => {
  it("recognizes loopback and RFC1918 hosts without treating public hosts as local", () => {
    for (const hostname of [
      "localhost",
      "127.0.0.1",
      "10.20.30.40",
      "172.16.0.1",
      "172.31.255.254",
      "192.168.1.20",
      "::1",
    ]) {
      assert.equal(isLocalNetworkHostname(hostname), true, hostname);
    }
    for (const hostname of ["172.15.0.1", "172.32.0.1", "8.8.8.8", "api.lumeine.in"]) {
      assert.equal(isLocalNetworkHostname(hostname), false, hostname);
    }
  });

  it("keeps auth cookies same-site when one local build serves loopback and LAN clients", () => {
    assert.equal(
      resolveAdminApiBase("http://192.168.1.20:4000/v1", {
        protocol: "http:",
        hostname: "127.0.0.1",
      }),
      "http://127.0.0.1:4000/v1",
    );
    assert.equal(
      resolveAdminApiBase("http://127.0.0.1:4000/v1", {
        protocol: "http:",
        hostname: "192.168.1.20",
      }),
      "http://192.168.1.20:4000/v1",
    );
  });

  it("never rewrites a configured public production API", () => {
    assert.equal(
      resolveAdminApiBase("https://api.lumeine.in/v1", {
        protocol: "https:",
        hostname: "admin.lumeine.in",
      }),
      "https://api.lumeine.in/v1",
    );
  });

  it("derives the conventional API port when no explicit base is configured", () => {
    assert.equal(
      resolveAdminApiBase("", { protocol: "http:", hostname: "192.168.1.20" }),
      "http://192.168.1.20:4000/v1",
    );
    assert.equal(resolveAdminApiBase(""), "http://127.0.0.1:4000/v1");
  });
});
