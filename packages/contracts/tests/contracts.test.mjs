import assert from "node:assert/strict";
import test from "node:test";
import {
  API_PATHS,
  AddCartItemRequestSchema,
  AddressInputSchema,
  AdminCloseReturnRequestSchema,
  AdminConfirmManualReturnPayoutRequestSchema,
  AdminInspectReturnRequestSchema,
  AdminRefundReturnRequestSchema,
  AdminResolveRefundRequestSchema,
  CreateOrderRequestSchema,
  MoneyPaiseSchema,
  OPENAPI_COMPONENT_SCHEMAS,
  OPENAPI_ENDPOINTS,
  OrderStatusSchema,
  PaymentStatusSchema,
  QuantitySchema,
  RazorpayWebhookSchema,
  ROLE_PERMISSIONS,
  SizeCodeSchema,
  apiPathBuilders,
} from "../dist/index.js";

const CART_ID = "1bba3c1e-5e6e-4a43-88b7-faca30b7c539";
const VARIANT_ID = "9e957b5d-5f45-45e9-90a4-40573164ec4b";

const validAddress = {
  fullName: "Aarohi Singh",
  line1: "21, Rose Garden Road",
  line2: "Sector 17",
  city: "Chandigarh",
  state: "Chandigarh",
  postalCode: "160017",
  country: "IN",
  phone: "+919876543210",
};

test("money accepts integer paise and rejects floats, negatives, and unsafe values", () => {
  assert.equal(MoneyPaiseSchema.parse(0), 0);
  assert.equal(MoneyPaiseSchema.parse(2_490_00), 2_490_00);
  assert.equal(MoneyPaiseSchema.safeParse(-1).success, false);
  assert.equal(MoneyPaiseSchema.safeParse(2490.5).success, false);
  assert.equal(
    MoneyPaiseSchema.safeParse(Number.MAX_SAFE_INTEGER + 1).success,
    false,
  );
  assert.equal(MoneyPaiseSchema.safeParse("249000").success, false);
});

test("apparel sizes and customer quantities remain within catalogue rules", () => {
  for (const size of ["XS", "S", "M", "L", "XL", "2XL", "3XL", "One Size"]) {
    assert.equal(SizeCodeSchema.safeParse(size).success, true);
  }
  assert.equal(SizeCodeSchema.safeParse("4XL").success, false);
  assert.equal(SizeCodeSchema.safeParse("32").success, false);

  assert.equal(QuantitySchema.parse(1), 1);
  assert.equal(QuantitySchema.parse(10), 10);
  for (const quantity of [0, 11, 1.5, "2"]) {
    assert.equal(QuantitySchema.safeParse(quantity).success, false);
  }
});

test("Indian checkout address requires a valid PIN and mobile number", () => {
  assert.deepEqual(AddressInputSchema.parse(validAddress), validAddress);
  assert.equal(
    AddressInputSchema.safeParse({ ...validAddress, postalCode: "012345" }).success,
    false,
  );
  assert.equal(
    AddressInputSchema.safeParse({ ...validAddress, postalCode: "16001" }).success,
    false,
  );
  assert.equal(
    AddressInputSchema.safeParse({ ...validAddress, phone: "+911234567890" }).success,
    false,
  );
  assert.equal(
    AddressInputSchema.safeParse({ ...validAddress, country: "US" }).success,
    false,
  );
});

test("order and payment state contracts reject invented states", () => {
  for (const status of [
    "draft",
    "payment_pending",
    "confirmed",
    "processing",
    "completed",
    "cancelled",
  ]) {
    assert.equal(OrderStatusSchema.safeParse(status).success, true);
  }
  assert.equal(OrderStatusSchema.safeParse("paid").success, false);
  assert.equal(OrderStatusSchema.safeParse("shipped").success, false);
  assert.equal(PaymentStatusSchema.safeParse("captured").success, true);
  assert.equal(PaymentStatusSchema.safeParse("successful").success, false);
});

test("customer order creation has no client-authoritative prices or line items", () => {
  const validRequest = {
    cartId: CART_ID,
    quoteToken: "quote.YWJjZGVmZ2hpamtsbW5vcA.signature",
    customerEmail: "aarohi@example.com",
    shippingAddress: validAddress,
    paymentMethod: "razorpay",
    termsAccepted: true,
  };

  const parsed = CreateOrderRequestSchema.parse(validRequest);
  assert.equal(Object.hasOwn(parsed, "totalPaise"), false);
  assert.equal(Object.hasOwn(parsed, "items"), false);

  for (const injected of [
    { totalPaise: 1 },
    { subtotalPaise: 1 },
    { shippingPaise: 0 },
    { items: [{ variantId: VARIANT_ID, quantity: 1, pricePaise: 1 }] },
    { pricePaise: 1 },
  ]) {
    assert.equal(
      CreateOrderRequestSchema.safeParse({ ...validRequest, ...injected }).success,
      false,
    );
  }
});

test("cart add request rejects injected price and accepts only variant plus quantity", () => {
  assert.deepEqual(AddCartItemRequestSchema.parse({
    variantId: VARIANT_ID,
    quantity: 2,
  }), {
    variantId: VARIANT_ID,
    quantity: 2,
  });
  assert.equal(
    AddCartItemRequestSchema.safeParse({
      variantId: VARIANT_ID,
      quantity: 2,
      unitPricePaise: 1,
    }).success,
    false,
  );
});

test("Razorpay webhook payload requires the event's primary entity", () => {
  const base = {
    entity: "event",
    account_id: "acc_lumeine",
    event: "payment.captured",
    contains: ["payment"],
    created_at: 1_722_500_000,
  };
  const payment = {
    entity: {
      id: "pay_ABC123",
      entity: "payment",
      amount: 249_000,
      currency: "INR",
      status: "captured",
      order_id: "order_ABC123",
    },
  };

  assert.equal(
    RazorpayWebhookSchema.safeParse({
      ...base,
      payload: { payment },
    }).success,
    true,
  );
  assert.equal(
    RazorpayWebhookSchema.safeParse({ ...base, payload: {} }).success,
    false,
  );
  assert.equal(
    RazorpayWebhookSchema.safeParse({
      ...base,
      payload: { payment: { entity: { ...payment.entity, amount: 10.5 } } },
    }).success,
    false,
  );
});

test("endpoint templates, concrete builders, OpenAPI registry, and owner RBAC stay exported", () => {
  assert.equal(API_PATHS.productBySlug, "/v1/products/{slug}");
  assert.equal(
    apiPathBuilders.productBySlug("silk & light"),
    "/v1/products/silk%20%26%20light",
  );
  assert.ok(OPENAPI_COMPONENT_SCHEMAS.CreateOrderRequest);
  assert.ok(OPENAPI_COMPONENT_SCHEMAS.RazorpayWebhook);
  assert.equal(API_PATHS.adminReturnInspect, "/v1/admin/returns/{returnId}/inspect");
  assert.equal(
    apiPathBuilders.adminReturnRefund(CART_ID),
    `/v1/admin/returns/${CART_ID}/refund`,
  );
  assert.ok(OPENAPI_COMPONENT_SCHEMAS.AdminInspectReturnRequest);
  assert.ok(OPENAPI_COMPONENT_SCHEMAS.AdminRefundReturnRequest);
  assert.equal(OPENAPI_ENDPOINTS.refundAdminReturn.path, API_PATHS.adminReturnRefund);
  assert.equal(
    apiPathBuilders.adminRefundResolve(CART_ID),
    `/v1/admin/refunds/${CART_ID}/resolve`,
  );
  assert.equal(OPENAPI_ENDPOINTS.resolveAdminRefund.path, API_PATHS.adminRefundResolve);
  assert.deepEqual(AdminResolveRefundRequestSchema.parse({}), {});
  assert.equal(
    AdminResolveRefundRequestSchema.safeParse({ force: true }).success,
    false,
  );
  assert.equal(
    apiPathBuilders.adminReturnManualPayout(CART_ID),
    `/v1/admin/returns/${CART_ID}/manual-payout`,
  );
  assert.equal(OPENAPI_ENDPOINTS.closeAdminReturn.path, API_PATHS.adminReturnClose);
  assert.ok(ROLE_PERMISSIONS.owner.includes("payments.refund"));
  assert.ok(ROLE_PERMISSIONS.owner.includes("admin.users.write"));
});

test("return inspection contract requires explicit item-level QC decisions", () => {
  assert.deepEqual(
    AdminInspectReturnRequestSchema.parse({
      items: [
        {
          returnItemId: VARIANT_ID,
          acceptedQuantity: 1,
          condition: "resellable",
          resolution: "refund",
          note: "Tags intact",
        },
      ],
      note: "QC completed",
    }),
    {
      items: [
        {
          returnItemId: VARIANT_ID,
          acceptedQuantity: 1,
          condition: "resellable",
          resolution: "refund",
          note: "Tags intact",
        },
      ],
      note: "QC completed",
    },
  );
  assert.equal(
    AdminInspectReturnRequestSchema.safeParse({
      items: [{ returnItemId: VARIANT_ID, acceptedQuantity: -1, condition: "new" }],
    }).success,
    false,
  );
  assert.deepEqual(
    AdminRefundReturnRequestSchema.parse({
      idempotencyKey: "return-refund-key-000001",
    }),
    { idempotencyKey: "return-refund-key-000001" },
  );
  assert.deepEqual(
    AdminConfirmManualReturnPayoutRequestSchema.parse({
      idempotencyKey: "cod-manual-payout-key-0001",
      payoutReference: "UTR-COD-2026-000001",
      note: "Bank statement verified",
    }),
    {
      idempotencyKey: "cod-manual-payout-key-0001",
      payoutReference: "UTR-COD-2026-000001",
      note: "Bank statement verified",
    },
  );
  assert.deepEqual(AdminCloseReturnRequestSchema.parse({}), {});
});
