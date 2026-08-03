import type { AppConfig } from "./config.js";
import {
  DomainError,
  type AdminPermission,
  type AdminRole,
  type AdminSession,
  type AdminUser,
} from "./domain.js";
import type { CommerceRepository } from "./repository.js";
import { hashPassword, randomToken, verifyPassword, verifyTotp } from "./security.js";

const ALL_PERMISSIONS: AdminPermission[] = [
  "admin.users.read",
  "admin.users.write",
  "catalogue.read",
  "catalogue.write",
  "catalogue.publish",
  "inventory.read",
  "inventory.adjust",
  "orders.read",
  "orders.manage",
  "payments.read",
  "payments.refund",
  "shipments.read",
  "shipments.manage",
  "returns.read",
  "returns.manage",
  "reports.read",
  "audit.read",
  "settings.read",
  "settings.write",
];

const ROLE_PERMISSIONS: Record<AdminRole, readonly AdminPermission[]> = {
  owner: ALL_PERMISSIONS,
  manager: ALL_PERMISSIONS.filter((permission) => !permission.startsWith("admin.users")),
  catalogue: ["catalogue.read", "catalogue.write", "catalogue.publish", "inventory.read"],
  fulfilment: [
    "inventory.read",
    "inventory.adjust",
    "orders.read",
    "orders.manage",
    "shipments.read",
    "shipments.manage",
    "returns.read",
    "returns.manage",
  ],
  support: [
    "orders.read",
    "orders.manage",
    "payments.read",
    "shipments.read",
    "returns.read",
    "returns.manage",
  ],
  analyst: [
    "catalogue.read",
    "inventory.read",
    "orders.read",
    "payments.read",
    "shipments.read",
    "returns.read",
    "reports.read",
  ],
};

export const permissionsFor = (roles: AdminRole[]): AdminPermission[] => [
  ...new Set(roles.flatMap((role) => ROLE_PERMISSIONS[role])),
];

export class AdminAuthService {
  constructor(
    private readonly repository: CommerceRepository,
    private readonly config: AppConfig,
    private readonly now: () => Date,
  ) {}

  async bootstrap(): Promise<void> {
    const existing = await this.repository.getAdminUserByEmail(this.config.adminBootstrapEmail);
    if (existing) return;
    const password = hashPassword(this.config.adminBootstrapPassword);
    const user: AdminUser = {
      id: this.repository.nextId("admin"),
      email: this.config.adminBootstrapEmail.toLowerCase(),
      displayName: "LUMEINE Owner",
      passwordSalt: password.salt,
      passwordHash: password.hash,
      totpSecret: this.config.adminBootstrapTotpSecret,
      roles: ["owner"],
      active: true,
      createdAt: this.now().toISOString(),
    };
    await this.repository.saveAdminUser(user);
  }

  async beginLogin(email: string, password: string): Promise<{ challengeToken: string; expiresAt: string; method: "totp" }> {
    const user = await this.repository.getAdminUserByEmail(email.toLowerCase());
    if (!user || !user.active || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      throw new DomainError(401, "INVALID_CREDENTIALS", "Email or password is incorrect");
    }
    const now = this.now();
    const challenge = {
      token: randomToken(32),
      adminUserId: user.id,
      createdAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + 5 * 60_000).toISOString(),
      consumedAt: null,
    };
    await this.repository.saveAdminLoginChallenge(challenge);
    return { challengeToken: challenge.token, expiresAt: challenge.expiresAt, method: "totp" };
  }

  async verifyChallenge(challengeToken: string, code: string): Promise<{ session: AdminSession; user: AdminUser; csrfToken: string }> {
    const challenge = await this.repository.consumeAdminLoginChallenge(challengeToken, this.now());
    if (!challenge) throw new DomainError(401, "INVALID_LOGIN_CHALLENGE", "Login challenge is invalid or expired");
    const user = await this.repository.getAdminUserById(challenge.adminUserId);
    if (!user || !user.active || !verifyTotp(user.totpSecret, code, this.now().getTime())) {
      throw new DomainError(401, "INVALID_TOTP", "The authentication code is invalid");
    }
    const now = this.now();
    const session: AdminSession = {
      id: this.repository.nextId("admin_session"),
      adminUserId: user.id,
      csrfToken: randomToken(24),
      createdAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + this.config.adminSessionHours * 60 * 60_000).toISOString(),
    };
    await this.repository.saveAdminSession(session);
    return { session, user, csrfToken: session.csrfToken };
  }

  async authenticate(sessionId: string): Promise<{ session: AdminSession; user: AdminUser; permissions: AdminPermission[] }> {
    const session = await this.repository.getAdminSession(sessionId);
    if (!session || Date.parse(session.expiresAt) <= this.now().getTime()) {
      if (session) await this.repository.deleteAdminSession(session.id);
      throw new DomainError(401, "ADMIN_UNAUTHENTICATED", "Admin session is missing or expired");
    }
    const user = await this.repository.getAdminUserById(session.adminUserId);
    if (!user || !user.active) throw new DomainError(401, "ADMIN_UNAUTHENTICATED", "Admin account is inactive");
    return { session, user, permissions: permissionsFor(user.roles) };
  }

  assertPermission(permissions: AdminPermission[], required: AdminPermission): void {
    if (!permissions.includes(required)) {
      throw new DomainError(403, "ADMIN_FORBIDDEN", "Admin role does not allow this action", { required });
    }
  }
}
