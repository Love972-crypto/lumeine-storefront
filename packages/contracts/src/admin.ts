import { z } from "zod";
import {
  EmailSchema,
  EntityIdSchema,
  IsoDateTimeSchema,
  OpaqueTokenSchema,
} from "./primitives.js";

export const AdminRoleSchema = z.enum([
  "owner",
  "manager",
  "catalogue",
  "fulfilment",
  "support",
  "analyst",
]);

export const AdminPermissionSchema = z.enum([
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
]);

export type AdminRole = z.infer<typeof AdminRoleSchema>;
export type AdminPermission = z.infer<typeof AdminPermissionSchema>;

export const ROLE_PERMISSIONS = {
  owner: AdminPermissionSchema.options,
  manager: [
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
  ],
  catalogue: [
    "catalogue.read",
    "catalogue.write",
    "catalogue.publish",
    "inventory.read",
  ],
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
} as const satisfies Record<AdminRole, readonly AdminPermission[]>;

export const AdminLoginRequestSchema = z.strictObject({
  email: EmailSchema,
  password: z.string().min(12).max(128),
});

export const AdminTwoFactorCodeSchema = z
  .string()
  .regex(/^[0-9]{6}$/)
  .describe("Six-digit TOTP code");

export const AdminLoginChallengeSchema = z.strictObject({
  challengeToken: OpaqueTokenSchema,
  expiresAt: IsoDateTimeSchema,
  method: z.literal("totp"),
});

export const AdminVerifyTwoFactorRequestSchema = z.strictObject({
  challengeToken: OpaqueTokenSchema,
  code: AdminTwoFactorCodeSchema,
});

export const AdminUserSchema = z.strictObject({
  id: EntityIdSchema,
  email: EmailSchema,
  displayName: z.string().trim().min(2).max(100),
  roles: z.array(AdminRoleSchema).min(1).max(AdminRoleSchema.options.length),
  permissions: z.array(AdminPermissionSchema),
  twoFactorEnabled: z.boolean(),
  active: z.boolean(),
  lastLoginAt: IsoDateTimeSchema.nullable(),
  createdAt: IsoDateTimeSchema,
  updatedAt: IsoDateTimeSchema,
});

export const AdminSessionSchema = z.strictObject({
  id: EntityIdSchema,
  user: AdminUserSchema,
  expiresAt: IsoDateTimeSchema,
  idleExpiresAt: IsoDateTimeSchema,
});

export const AdminTwoFactorSetupSchema = z.strictObject({
  provisioningUri: z.string().url().max(2048),
  secretMasked: z.string().min(8).max(64),
  recoveryCodes: z.array(z.string().min(8).max(64)).min(5).max(20),
});

export const AdminConfirmTwoFactorSetupRequestSchema = z.strictObject({
  code: AdminTwoFactorCodeSchema,
});

export const CreateAdminUserRequestSchema = z.strictObject({
  email: EmailSchema,
  displayName: z.string().trim().min(2).max(100),
  roles: z.array(AdminRoleSchema).min(1).max(AdminRoleSchema.options.length),
});

export const UpdateAdminRolesRequestSchema = z.strictObject({
  roles: z.array(AdminRoleSchema).min(1).max(AdminRoleSchema.options.length),
});

export const AdminAuditLogSchema = z.strictObject({
  id: EntityIdSchema,
  actorAdminId: EntityIdSchema,
  action: z.string().min(3).max(120),
  targetType: z.string().min(1).max(100),
  targetId: z.string().min(1).max(160),
  requestId: z.string().min(8).max(128),
  ipAddress: z.union([z.ipv4(), z.ipv6()]),
  metadata: z.record(z.string(), z.unknown()),
  createdAt: IsoDateTimeSchema,
});
