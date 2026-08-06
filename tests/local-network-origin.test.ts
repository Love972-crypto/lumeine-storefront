import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  isLocalNetworkHostname,
  resolveLocalApiBase,
} from "../lib/local-network-origin.js";

describe("local browser API origin", () => {
  it("classifies loopback and private IPv4 ranges", () => {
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

  it("rewrites either local build host to the local host actually opened by the browser", () => {
    assert.equal(
      resolveLocalApiBase("http://192.168.1.20:4000/v1", {
        protocol: "http:",
        hostname: "127.0.0.1",
      }),
      "http://127.0.0.1:4000/v1",
    );
    assert.equal(
      resolveLocalApiBase("http://127.0.0.1:4000/v1", {
        protocol: "http:",
        hostname: "192.168.1.20",
      }),
      "http://192.168.1.20:4000/v1",
    );
  });

  it("preserves public production APIs and supplies a safe local fallback", () => {
    assert.equal(
      resolveLocalApiBase("https://api.lumeine.in/v1", {
        protocol: "https:",
        hostname: "admin.lumeine.in",
      }),
      "https://api.lumeine.in/v1",
    );
    assert.equal(resolveLocalApiBase(""), "http://127.0.0.1:4000/v1");
  });
});
