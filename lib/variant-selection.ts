import type { ProductVariant } from "./catalog-model";

export function selectAvailableVariant(
  variants: readonly ProductVariant[],
  colorId?: string,
  size?: string,
): ProductVariant | undefined {
  const match = variants.find(
    (variant) =>
      variant.inStock &&
      (!colorId || variant.colorId === colorId) &&
      (!size || variant.size === size),
  );

  if (colorId || size) return match;
  return variants.find((variant) => variant.inStock);
}
