import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { loadConfig, type AppConfig } from "../src/config.js";

const productionOverrides: Partial<AppConfig> = {
  nodeEnv: "production",
  storeDriver: "mysql",
  corsOrigins: ["https://shop.lumeine.com", "https://admin.lumeine.com"],
  mediaOrigin: "https://cdn.lumeine.example",
  cookieSecret: "cookie-secret-production-2026-very-long-and-unique",
  adminDataEncryptionKey: "admin-encryption-production-2026-unique-key",
  adminBootstrapEmail: "owner@lumeine.com",
  adminBootstrapPassword: "OwnerPassphrase!2026",
  adminBootstrapTotpSecret: "KRSXG5DSNFXGOIDBNZ2A",
  internalJobSecret: "internal-job-production-2026-unique-secret",
  razorpayWebhookSecret: "razorpay-webhook-production-2026-unique",
  shiprocketWebhookSecret: "shiprocket-webhook-production-2026-unique",
  checkoutEnabled: false,
  shipmentCreationEnabled: false,
  paymentDriver: "mock",
  shippingDriver: "mock",
  emailDriver: "console",
};

describe("production configuration safety", () => {
  it("accepts a fail-closed production boot with unique secrets and commerce disabled", () => {
    const config = loadConfig(productionOverrides);
    assert.equal(config.checkoutEnabled, false);
    assert.equal(config.shipmentCreationEnabled, false);
    assert.equal(config.storeDriver, "mysql");
  });

  it("rejects ephemeral storage and placeholder or shared secrets", () => {
    assert.throws(
      () => loadConfig({ ...productionOverrides, storeDriver: "memory" }),
      /memory is forbidden in production/u,
    );
    assert.throws(
      () => loadConfig({ ...productionOverrides, cookieSecret: "replace-with-at-least-32-random-characters" }),
      /must not be a placeholder/u,
    );
    assert.throws(
      () => loadConfig({ ...productionOverrides, adminDataEncryptionKey: "" }),
      /ADMIN_DATA_ENCRYPTION_KEY/u,
    );
    assert.throws(
      () => loadConfig({ ...productionOverrides, adminBootstrapTotpSecret: "JBSWY3DPEHPK3PXP" }),
      /unique ADMIN_BOOTSTRAP_TOTP_SECRET/u,
    );
    assert.throws(
      () => loadConfig({ ...productionOverrides, mediaOrigin: "http://cdn.lumeine.example" }),
      /MEDIA_ORIGIN must use HTTPS/u,
    );
    assert.throws(
      () => loadConfig({ ...productionOverrides, mediaOrigin: "https://cdn.lumeine.example/assets" }),
      /MEDIA_ORIGIN must not include a path/u,
    );
    assert.throws(
      () =>
        loadConfig({
          ...productionOverrides,
          adminDataEncryptionKey: productionOverrides.cookieSecret,
        }),
      /must be different/u,
    );
  });

  it("rejects unsafe production origins, bootstrap identity, webhooks, and durations", () => {
    assert.throws(
      () => loadConfig({ ...productionOverrides, corsOrigins: ["http://localhost:3000"] }),
      /public HTTPS origins/u,
    );
    assert.throws(
      () => loadConfig({ ...productionOverrides, corsOrigins: ["https://shop.lumeine.com/path"] }),
      /exact URL origins/u,
    );
    assert.throws(
      () => loadConfig({ ...productionOverrides, adminBootstrapEmail: "owner@lumeine.local" }),
      /ADMIN_BOOTSTRAP_EMAIL/u,
    );
    assert.throws(
      () => loadConfig({ ...productionOverrides, razorpayWebhookSecret: "local_webhook" }),
      /webhook secrets/u,
    );
    assert.throws(
      () => loadConfig({ ...productionOverrides, quoteMinutes: 0 }),
      /durations must be positive integers/u,
    );
    assert.throws(
      () => loadConfig({ ...productionOverrides, port: 70_000 }),
      /between 1 and 65535/u,
    );
  });

  it("forbids mock providers and non-SMTP delivery when production switches are enabled", () => {
    assert.throws(
      () => loadConfig({ ...productionOverrides, checkoutEnabled: true }),
      /PAYMENT_DRIVER=mock/u,
    );
    assert.throws(
      () => loadConfig({ ...productionOverrides, shipmentCreationEnabled: true }),
      /SHIPPING_DRIVER=mock/u,
    );

    const liveProviders: Partial<AppConfig> = {
      ...productionOverrides,
      checkoutEnabled: true,
      paymentDriver: "razorpay_live",
      razorpayKeyId: "rzp_live_real_account_key",
      razorpayKeySecret: "razorpay-production-secret-value",
      razorpayWebhookSecret: "razorpay-production-webhook-value",
      emailDriver: "console",
    };
    assert.throws(() => loadConfig(liveProviders), /EMAIL_DRIVER=smtp/u);
  });
});
