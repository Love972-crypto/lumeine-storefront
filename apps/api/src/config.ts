import { DomainError } from "./domain.js";

export type StoreDriver = "memory" | "mysql";
export type PaymentDriver = "mock" | "razorpay_test" | "razorpay_live";
export type ShippingDriver = "mock" | "shiprocket";
export type EmailDriver = "console" | "memory" | "mailpit" | "smtp";

export type AppConfig = {
  nodeEnv: "development" | "test" | "production";
  host: string;
  port: number;
  storeDriver: StoreDriver;
  corsOrigins: string[];
  mediaOrigin: string;
  cookieSecret: string;
  adminDataEncryptionKey: string;
  guestCookieName: string;
  guestCsrfCookieName: string;
  adminCookieName: string;
  adminCsrfCookieName: string;
  adminBootstrapEmail: string;
  adminBootstrapPassword: string;
  adminBootstrapTotpSecret: string;
  paymentDriver: PaymentDriver;
  razorpayKeyId: string;
  razorpayKeySecret: string;
  razorpayWebhookSecret: string;
  shippingDriver: ShippingDriver;
  shiprocketToken: string;
  shiprocketWebhookSecret: string;
  emailDriver: EmailDriver;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPassword: string;
  smtpFrom: string;
  internalJobSecret: string;
  checkoutEnabled: boolean;
  shipmentCreationEnabled: boolean;
  reservationMinutes: number;
  quoteMinutes: number;
  sessionDays: number;
  adminSessionHours: number;
};

const integer = (value: string | undefined, fallback: number, name: string): number => {
  if (value === undefined || value === "") return fallback;
  if (!/^\d+$/u.test(value.trim())) {
    throw new DomainError(500, "INVALID_CONFIGURATION", `${name} must be an integer`);
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed)) {
    throw new DomainError(500, "INVALID_CONFIGURATION", `${name} must be a safe integer`);
  }
  return parsed;
};

const list = (value: string | undefined, fallback: string[]): string[] =>
  value
    ? value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    : fallback;

const boolean = (value: string | undefined, fallback: boolean, name: string): boolean => {
  if (value === undefined) return fallback;
  const normalized = value.trim().toLowerCase();
  if (normalized !== "true" && normalized !== "false") {
    throw new DomainError(500, "INVALID_CONFIGURATION", `${name} must be true or false`);
  }
  return normalized === "true";
};

const looksLikePlaceholder = (value: string): boolean =>
  /(?:replace|change.?me|example|local[_-]|local-only|default)/iu.test(value);

const parseExactOrigin = (value: string, name: string): URL => {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new DomainError(500, "INVALID_CONFIGURATION", `${name} must contain absolute URL origins`);
  }
  if (
    !["http:", "https:"].includes(parsed.protocol) ||
    parsed.username ||
    parsed.password ||
    parsed.pathname !== "/" ||
    parsed.search ||
    parsed.hash ||
    parsed.origin !== value
  ) {
    throw new DomainError(500, "INVALID_CONFIGURATION", `${name} must contain exact URL origins`);
  }
  return parsed;
};

export const loadConfig = (overrides: Partial<AppConfig> = {}): AppConfig => {
  const environment = process.env.NODE_ENV;
  const nodeEnv =
    environment === "production" || environment === "test" ? environment : "development";

  const config: AppConfig = {
    nodeEnv,
    host: process.env.HOST || "0.0.0.0",
    port: integer(process.env.PORT, 4000, "PORT"),
    storeDriver: (process.env.STORE_DRIVER || "memory") as StoreDriver,
    corsOrigins: list(process.env.CORS_ORIGINS, ["http://localhost:3000", "http://localhost:3001"]),
    mediaOrigin: process.env.MEDIA_ORIGIN || "http://localhost:3000",
    cookieSecret: process.env.COOKIE_SECRET || "local-only-cookie-secret-change-before-production",
    adminDataEncryptionKey: process.env.ADMIN_DATA_ENCRYPTION_KEY || "",
    guestCookieName: "lumeine_guest",
    guestCsrfCookieName: "lumeine_csrf",
    adminCookieName: "lumeine_admin",
    adminCsrfCookieName: "lumeine_admin_csrf",
    adminBootstrapEmail: process.env.ADMIN_BOOTSTRAP_EMAIL || "owner@lumeine.local",
    adminBootstrapPassword: process.env.ADMIN_BOOTSTRAP_PASSWORD || "ChangeMe!123",
    adminBootstrapTotpSecret: process.env.ADMIN_BOOTSTRAP_TOTP_SECRET || "JBSWY3DPEHPK3PXP",
    paymentDriver: (process.env.PAYMENT_DRIVER || "mock") as PaymentDriver,
    razorpayKeyId: process.env.RAZORPAY_KEY_ID || "rzp_test_lumeine",
    razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || "local_razorpay_key_secret",
    razorpayWebhookSecret:
      process.env.RAZORPAY_WEBHOOK_SECRET || "local_razorpay_webhook_secret",
    shippingDriver: (process.env.SHIPPING_DRIVER || "mock") as ShippingDriver,
    shiprocketToken: process.env.SHIPROCKET_TOKEN || "",
    shiprocketWebhookSecret:
      process.env.SHIPROCKET_WEBHOOK_SECRET || "local_shiprocket_webhook_secret",
    emailDriver: (process.env.EMAIL_DRIVER || "console") as EmailDriver,
    smtpHost: process.env.SMTP_HOST || "127.0.0.1",
    smtpPort: integer(process.env.SMTP_PORT, 1025, "SMTP_PORT"),
    smtpSecure: boolean(process.env.SMTP_SECURE, false, "SMTP_SECURE"),
    smtpUser: process.env.SMTP_USER || "",
    smtpPassword: process.env.SMTP_PASSWORD || "",
    smtpFrom: process.env.SMTP_FROM || "LUMEINE <orders@lumeine.in>",
    internalJobSecret: process.env.INTERNAL_JOB_SECRET || "local_internal_job_secret",
    checkoutEnabled: boolean(
      process.env.CHECKOUT_ENABLED,
      nodeEnv !== "production",
      "CHECKOUT_ENABLED",
    ),
    shipmentCreationEnabled: boolean(
      process.env.SHIPMENT_CREATION_ENABLED,
      nodeEnv !== "production",
      "SHIPMENT_CREATION_ENABLED",
    ),
    reservationMinutes: integer(process.env.RESERVATION_MINUTES, 15, "RESERVATION_MINUTES"),
    quoteMinutes: integer(process.env.QUOTE_MINUTES, 15, "QUOTE_MINUTES"),
    sessionDays: integer(process.env.SESSION_DAYS, 30, "SESSION_DAYS"),
    adminSessionHours: integer(process.env.ADMIN_SESSION_HOURS, 8, "ADMIN_SESSION_HOURS"),
    ...overrides,
  };

  if (!(["memory", "mysql"] as string[]).includes(config.storeDriver)) {
    throw new DomainError(500, "INVALID_CONFIGURATION", "STORE_DRIVER must be memory or mysql");
  }
  if (!(["mock", "razorpay_test", "razorpay_live"] as string[]).includes(config.paymentDriver)) {
    throw new DomainError(500, "INVALID_CONFIGURATION", "Unsupported PAYMENT_DRIVER");
  }
  if (!(["mock", "shiprocket"] as string[]).includes(config.shippingDriver)) {
    throw new DomainError(500, "INVALID_CONFIGURATION", "Unsupported SHIPPING_DRIVER");
  }
  if (!(["console", "memory", "mailpit", "smtp"] as string[]).includes(config.emailDriver)) {
    throw new DomainError(500, "INVALID_CONFIGURATION", "Unsupported EMAIL_DRIVER");
  }
  if (
    !Number.isInteger(config.port) ||
    config.port < 1 ||
    config.port > 65_535 ||
    !Number.isInteger(config.smtpPort) ||
    config.smtpPort < 1 ||
    config.smtpPort > 65_535
  ) {
    throw new DomainError(500, "INVALID_CONFIGURATION", "PORT and SMTP_PORT must be between 1 and 65535");
  }
  if (
    [
      config.reservationMinutes,
      config.quoteMinutes,
      config.sessionDays,
      config.adminSessionHours,
    ].some((value) => !Number.isSafeInteger(value) || value <= 0)
  ) {
    throw new DomainError(
      500,
      "INVALID_CONFIGURATION",
      "Reservation, quote, guest-session, and admin-session durations must be positive integers",
    );
  }
  if (config.corsOrigins.length === 0) {
    throw new DomainError(500, "INVALID_CONFIGURATION", "CORS_ORIGINS must contain at least one origin");
  }
  const parsedCorsOrigins = config.corsOrigins.map((origin) =>
    parseExactOrigin(origin, "CORS_ORIGINS"),
  );
  let parsedMediaOrigin: URL;
  try {
    parsedMediaOrigin = new URL(config.mediaOrigin);
  } catch {
    throw new DomainError(500, "INVALID_CONFIGURATION", "MEDIA_ORIGIN must be an absolute URL origin");
  }
  if (parsedMediaOrigin.origin !== config.mediaOrigin.replace(/\/$/u, "")) {
    throw new DomainError(500, "INVALID_CONFIGURATION", "MEDIA_ORIGIN must not include a path");
  }
  if (
    config.nodeEnv === "production" &&
    config.storeDriver !== "memory" &&
    parsedMediaOrigin.protocol !== "https:"
  ) {
    throw new DomainError(500, "INVALID_CONFIGURATION", "MEDIA_ORIGIN must use HTTPS in production");
  }
  if (config.nodeEnv === "production") {
    const localHostname = (hostname: string): boolean =>
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "::1" ||
      hostname.endsWith(".local");
    if (
      parsedCorsOrigins.some(
        (origin) => origin.protocol !== "https:" || localHostname(origin.hostname),
      )
    ) {
      throw new DomainError(
        500,
        "INVALID_CONFIGURATION",
        "Production CORS_ORIGINS must be exact public HTTPS origins",
      );
    }
    if (localHostname(parsedMediaOrigin.hostname)) {
      throw new DomainError(500, "INVALID_CONFIGURATION", "Production MEDIA_ORIGIN must be public");
    }
  }
  if (config.emailDriver === "smtp" && (!config.smtpHost || !config.smtpFrom)) {
    throw new DomainError(500, "INVALID_CONFIGURATION", "SMTP host and sender are required");
  }
  if (config.nodeEnv === "production" && config.storeDriver === "memory") {
    throw new DomainError(
      500,
      "EPHEMERAL_STORE_FORBIDDEN",
      "STORE_DRIVER=memory is forbidden in production",
    );
  }
  if (config.nodeEnv === "production" && config.cookieSecret.length < 32) {
    throw new DomainError(500, "INVALID_CONFIGURATION", "COOKIE_SECRET must be at least 32 characters");
  }
  if (config.nodeEnv === "production" && looksLikePlaceholder(config.cookieSecret)) {
    throw new DomainError(500, "INVALID_CONFIGURATION", "COOKIE_SECRET must not be a placeholder");
  }
  if (
    config.nodeEnv === "production" &&
    (config.adminDataEncryptionKey.length < 32 || looksLikePlaceholder(config.adminDataEncryptionKey))
  ) {
    throw new DomainError(
      500,
      "INVALID_CONFIGURATION",
      "ADMIN_DATA_ENCRYPTION_KEY must be a unique secret of at least 32 characters",
    );
  }
  if (
    config.nodeEnv === "production" &&
    (config.cookieSecret === config.adminDataEncryptionKey ||
      config.cookieSecret === config.internalJobSecret ||
      config.adminDataEncryptionKey === config.internalJobSecret)
  ) {
    throw new DomainError(
      500,
      "INVALID_CONFIGURATION",
      "Cookie, admin-data encryption, and internal-job secrets must be different",
    );
  }
  if (
    config.nodeEnv === "production" &&
    (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/u.test(config.adminBootstrapEmail) ||
      /(?:\.local|\.example)$/iu.test(config.adminBootstrapEmail))
  ) {
    throw new DomainError(
      500,
      "INVALID_CONFIGURATION",
      "A non-placeholder ADMIN_BOOTSTRAP_EMAIL is required in production",
    );
  }
  if (
    config.nodeEnv === "production" &&
    (config.adminBootstrapPassword.length < 12 || looksLikePlaceholder(config.adminBootstrapPassword))
  ) {
    throw new DomainError(
      500,
      "INVALID_CONFIGURATION",
      "Development or placeholder admin password is forbidden in production",
    );
  }
  if (
    config.nodeEnv === "production" &&
    (config.adminBootstrapTotpSecret === "JBSWY3DPEHPK3PXP" ||
      config.adminBootstrapTotpSecret.length < 16)
  ) {
    throw new DomainError(
      500,
      "INVALID_CONFIGURATION",
      "A unique ADMIN_BOOTSTRAP_TOTP_SECRET is required in production",
    );
  }
  if (
    config.nodeEnv === "production" &&
    (config.internalJobSecret.length < 32 || looksLikePlaceholder(config.internalJobSecret))
  ) {
    throw new DomainError(
      500,
      "INVALID_CONFIGURATION",
      "INTERNAL_JOB_SECRET must be a unique secret of at least 32 characters",
    );
  }
  if (
    config.nodeEnv === "production" &&
    [config.razorpayWebhookSecret, config.shiprocketWebhookSecret].some(
      (value) => value.length < 24 || looksLikePlaceholder(value),
    )
  ) {
    throw new DomainError(
      500,
      "INVALID_CONFIGURATION",
      "Unique Razorpay and Shiprocket webhook secrets are required in production",
    );
  }
  if (config.nodeEnv === "production" && config.checkoutEnabled && config.paymentDriver === "mock") {
    throw new DomainError(
      500,
      "INVALID_CONFIGURATION",
      "PAYMENT_DRIVER=mock is forbidden when production checkout is enabled",
    );
  }
  if (
    config.nodeEnv === "production" &&
    config.shipmentCreationEnabled &&
    config.shippingDriver === "mock"
  ) {
    throw new DomainError(
      500,
      "INVALID_CONFIGURATION",
      "SHIPPING_DRIVER=mock is forbidden when production shipment creation is enabled",
    );
  }
  if (
    config.nodeEnv === "production" &&
    config.checkoutEnabled &&
    [config.razorpayKeyId, config.razorpayKeySecret, config.razorpayWebhookSecret].some(
      (value) => !value || looksLikePlaceholder(value),
    )
  ) {
    throw new DomainError(
      500,
      "INVALID_CONFIGURATION",
      "Non-placeholder Razorpay credentials are required when production checkout is enabled",
    );
  }
  if (
    config.nodeEnv === "production" &&
    config.shipmentCreationEnabled &&
    (!config.shiprocketToken || looksLikePlaceholder(config.shiprocketWebhookSecret))
  ) {
    throw new DomainError(
      500,
      "INVALID_CONFIGURATION",
      "Shiprocket credentials are required when production shipment creation is enabled",
    );
  }
  if (
    config.nodeEnv === "production" &&
    config.checkoutEnabled &&
    config.emailDriver !== "smtp"
  ) {
    throw new DomainError(
      500,
      "INVALID_CONFIGURATION",
      "EMAIL_DRIVER=smtp is required when production checkout is enabled",
    );
  }
  if (config.paymentDriver !== "mock" && (!config.razorpayKeyId || !config.razorpayKeySecret)) {
    throw new DomainError(500, "INVALID_CONFIGURATION", "Razorpay credentials are required");
  }
  if (config.shippingDriver === "shiprocket" && !config.shiprocketToken) {
    throw new DomainError(500, "INVALID_CONFIGURATION", "SHIPROCKET_TOKEN is required");
  }

  return config;
};
