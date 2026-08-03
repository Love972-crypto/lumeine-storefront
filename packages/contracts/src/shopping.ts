import { z } from "zod";
import {
  EntityIdSchema,
  HexColourSchema,
  IsoDateTimeSchema,
  MoneyPaiseSchema,
  QuantitySchema,
  SizeCodeSchema,
  SkuSchema,
  SlugSchema,
} from "./primitives.js";

export const CreateGuestSessionRequestSchema = z.strictObject({});

export const GuestSessionSchema = z.strictObject({
  id: EntityIdSchema,
  expiresAt: IsoDateTimeSchema,
  createdAt: IsoDateTimeSchema,
});

/** Price is intentionally absent: the API resolves it from the variant. */
export const AddCartItemRequestSchema = z.strictObject({
  variantId: EntityIdSchema,
  quantity: QuantitySchema,
});

export const UpdateCartItemRequestSchema = z
  .strictObject({
    variantId: EntityIdSchema.optional(),
    quantity: QuantitySchema.optional(),
  })
  .refine(
    (value) => value.variantId !== undefined || value.quantity !== undefined,
    "Variant or quantity is required",
  );

export const CartItemSchema = z.strictObject({
  id: EntityIdSchema,
  variantId: EntityIdSchema,
  productSlug: SlugSchema,
  productName: z.string().min(1).max(160),
  sku: SkuSchema,
  size: SizeCodeSchema,
  colourName: z.string().min(1).max(50),
  colourHex: HexColourSchema,
  imageUrl: z.string().url().max(2048),
  quantity: QuantitySchema,
  unitPricePaise: MoneyPaiseSchema,
  lineTotalPaise: MoneyPaiseSchema,
  inStock: z.boolean(),
  availableQuantity: z.number().int().nonnegative().optional(),
});

export const CartSchema = z.strictObject({
  id: EntityIdSchema,
  sessionId: EntityIdSchema,
  items: z.array(CartItemSchema).max(100),
  itemCount: z.number().int().nonnegative(),
  subtotalPaise: MoneyPaiseSchema,
  currency: z.literal("INR"),
  updatedAt: IsoDateTimeSchema,
});

export const AddWishlistItemRequestSchema = z.strictObject({
  variantId: EntityIdSchema,
});

export const WishlistItemSchema = z.strictObject({
  id: EntityIdSchema,
  variantId: EntityIdSchema,
  productSlug: SlugSchema,
  productName: z.string().min(1).max(160),
  size: SizeCodeSchema,
  colourName: z.string().min(1).max(50),
  imageUrl: z.string().url().max(2048),
  pricePaise: MoneyPaiseSchema,
  inStock: z.boolean(),
  addedAt: IsoDateTimeSchema,
});

export const WishlistSchema = z.strictObject({
  id: EntityIdSchema,
  sessionId: EntityIdSchema,
  items: z.array(WishlistItemSchema).max(500),
  updatedAt: IsoDateTimeSchema,
});

export type GuestSession = z.infer<typeof GuestSessionSchema>;
export type AddCartItemRequest = z.infer<typeof AddCartItemRequestSchema>;
export type UpdateCartItemRequest = z.infer<typeof UpdateCartItemRequestSchema>;
export type Cart = z.infer<typeof CartSchema>;
export type Wishlist = z.infer<typeof WishlistSchema>;
