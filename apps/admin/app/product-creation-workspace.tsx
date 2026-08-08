"use client";

import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { normalizeProductColourId } from "@lumeine/contracts";

export type ProductImageSlot = "primary" | "alternate";

export type ProductImageUpload = {
  id: string;
  url: string;
  contentType: string;
  width: number;
  height: number;
  bytes: number;
  originalFilename: string;
};

export type NewProductVariantInput = {
  sku: string;
  size: string;
  colour: {
    name: string;
    hex: string;
  };
  pricePaise: number;
  compareAtPricePaise: number | null;
  openingStock: number;
  active: boolean;
};

export type NewProductInput = {
  name: string;
  slug: string;
  description: string;
  categorySlug: string;
  categoryName: string;
  collectionSlugs: string[];
  occasions: string[];
  fabric: string;
  fit: string;
  care: string;
  badge: "new" | "bestseller" | "limited" | null;
  tags: string[];
  media: Array<{
    id: string;
    url: string;
    alt: string;
    width: number;
    height: number;
    position: 0 | 1;
  }>;
  variants: NewProductVariantInput[];
};

export type CreatedProductSummary = {
  id: string;
  name: string;
  status: "draft" | "active" | "archived";
};

export type ProductCreationSubmitHandler = (
  input: NewProductInput,
  idempotencyKey: string,
) => Promise<CreatedProductSummary>;

export type ProductImageUploadHandler = (
  file: File,
  slot: ProductImageSlot,
) => Promise<ProductImageUpload>;

export type ProductPublishHandler = (
  productId: string,
) => Promise<CreatedProductSummary>;

type ProductCreationWorkspaceProps = {
  onCancel: () => void;
  onSubmit: ProductCreationSubmitHandler;
  onUploadImage: ProductImageUploadHandler;
  onPublishProduct: ProductPublishHandler;
  onComplete?: (product: CreatedProductSummary) => void;
};

type Step = 1 | 2 | 3 | 4;

type ProductDraft = {
  name: string;
  slug: string;
  categorySlug: string;
  badge: "" | "new" | "bestseller" | "limited";
  collection: string;
  occasion: string;
  description: string;
  fabric: string;
  fit: string;
  care: string;
};

type VariantDraft = {
  key: string;
  sku: string;
  size: string;
  colorName: string;
  colorHex: string;
  price: string;
  compareAtPrice: string;
  openingStock: string;
};

type ImageDraft = {
  fileName: string;
  upload: ProductImageUpload | null;
  previewUrl: string;
  localUrl: string;
};

type UploadState = "idle" | "uploading" | "ready" | "error";

type FieldErrors = Record<string, string>;

const categoryOptions = [
  { value: "suit-sets", label: "Suit sets" },
  { value: "sarees", label: "Sarees & drapes" },
  { value: "lehengas", label: "Lehengas" },
  { value: "kurta-sets", label: "Kurta sets" },
  { value: "dresses", label: "Dresses" },
  { value: "denim", label: "Denim" },
  { value: "western", label: "Western separates" },
  { value: "fusion", label: "Fusion" },
] as const;

const collectionOptions = [
  { value: "suit-sets", label: "Suit Sets" },
  { value: "kurta-sets", label: "Kurta Sets" },
  { value: "lehengas", label: "Lehengas" },
  { value: "fusion", label: "Fusion" },
  { value: "sarees", label: "Contemporary Sarees" },
  { value: "dresses", label: "Dresses" },
  { value: "denim", label: "Denim" },
  { value: "tailoring", label: "Tailoring" },
  { value: "tops", label: "Tops & Shirts" },
  { value: "gen-z-edit", label: "Gen Z Edit" },
  { value: "teen-edit", label: "Teen Edit" },
] as const;

const occasionOptions = [
  { value: "everyday", label: "Everyday" },
  { value: "work", label: "Work" },
  { value: "brunch", label: "Brunch" },
  { value: "festive", label: "Festive" },
  { value: "wedding", label: "Wedding guest" },
  { value: "evening", label: "Evening" },
  { value: "vacation", label: "Vacation" },
] as const;

const sizeOptions = ["XS", "S", "M", "L", "XL", "2XL", "3XL", "One Size"] as const;

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;
const skuPattern = /^[A-Z0-9][A-Z0-9._-]{2,63}$/u;
const colourHexPattern = /^#[0-9A-F]{6}$/iu;
const canonicalStockPattern = /^(?:0|[1-9][0-9]*)$/u;
const canonicalMoneyPattern = /^(?:0|[1-9][0-9]*)(?:\.([0-9]{1,2}))?$/u;
const maximumInventoryQuantity = 1_000_000;
const maximumVariants = 200;

const steps: Array<{ number: Step; short: string; title: string }> = [
  { number: 1, short: "Product", title: "Product identity" },
  { number: 2, short: "Story & media", title: "Story and photography" },
  { number: 3, short: "Variants", title: "Sizes, prices and stock" },
  { number: 4, short: "Review", title: "Review and publish" },
];

const emptyDraft: ProductDraft = {
  name: "",
  slug: "",
  categorySlug: "",
  badge: "new",
  collection: "",
  occasion: "",
  description: "",
  fabric: "",
  fit: "",
  care: "Dry clean only",
};

function makeVariant(index: number): VariantDraft {
  return {
    key: `${Date.now()}-${index}-${Math.random().toString(36).slice(2)}`,
    sku: "",
    size: "",
    colorName: "",
    colorHex: "#6b2f45",
    price: "",
    compareAtPrice: "",
    openingStock: "0",
  };
}

function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/gu, "")
    .toLowerCase()
    .replace(/&/gu, " and ")
    .replace(/[^a-z0-9]+/gu, "-")
    .replace(/^-+|-+$/gu, "")
    .slice(0, 100);
}

function normaliseSku(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9._-]/gu, "").slice(0, 64);
}

function moneyPaise(value: string): number | null {
  if (value.length > 17) return null;
  const match = canonicalMoneyPattern.exec(value);
  if (!match) return null;
  const [whole = "0", fraction = ""] = value.split(".");
  const paise = (BigInt(whole) * 100n) + BigInt(fraction.padEnd(2, "0") || "0");
  if (paise > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  return Number(paise);
}

function formatMoney(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}

function derivedTags(categorySlug: string, occasion: string, collectionSlugs: string[]): string[] {
  return [...new Set([categorySlug, slugify(occasion), ...collectionSlugs].filter(Boolean))];
}

function canonicalStock(value: string): number | null {
  if (!canonicalStockPattern.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed <= maximumInventoryQuantity ? parsed : null;
}

function createWizardIdempotencyKey(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") return globalThis.crypto.randomUUID();
  const time = Date.now().toString(36);
  const random = `${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
  return `product-${time}-${random}`;
}

function fieldErrorId(field: string): string {
  return `new-product-${field.replace(/[^a-z0-9-]/giu, "-")}-error`;
}

function readError(error: unknown): string {
  return error instanceof Error ? error.message : "The product could not be saved. Please try again.";
}

function ErrorText({ field, errors }: { field: string; errors: FieldErrors }) {
  const message = errors[field];
  if (!message) return null;
  return <small className="creation-field-error" id={fieldErrorId(field)}>{message}</small>;
}

export default function ProductCreationWorkspace({
  onCancel,
  onSubmit,
  onUploadImage,
  onPublishProduct,
  onComplete,
}: ProductCreationWorkspaceProps) {
  const [step, setStep] = useState<Step>(1);
  const [draft, setDraft] = useState<ProductDraft>(emptyDraft);
  const [variants, setVariants] = useState<VariantDraft[]>([makeVariant(0)]);
  const [primaryImage, setPrimaryImage] = useState<ImageDraft | null>(null);
  const [alternateImage, setAlternateImage] = useState<ImageDraft | null>(null);
  const [primaryState, setPrimaryState] = useState<UploadState>("idle");
  const [alternateState, setAlternateState] = useState<UploadState>("idle");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<"draft" | "active" | null>(null);
  const [completed, setCompleted] = useState<CreatedProductSummary | null>(null);
  const [pendingCreatedDraft, setPendingCreatedDraft] = useState<CreatedProductSummary | null>(null);
  const [slugEdited, setSlugEdited] = useState(false);
  const [createIdempotencyKey] = useState(createWizardIdempotencyKey);
  const localUrls = useRef(new Set<string>());
  const uploadGeneration = useRef<Record<ProductImageSlot, number>>({ primary: 0, alternate: 0 });
  const topRef = useRef<HTMLElement>(null);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const completionRef = useRef<HTMLElement>(null);

  useEffect(() => () => {
    uploadGeneration.current.primary += 1;
    uploadGeneration.current.alternate += 1;
    localUrls.current.forEach((url) => URL.revokeObjectURL(url));
    localUrls.current.clear();
  }, []);

  useEffect(() => {
    if (completed) completionRef.current?.focus();
  }, [completed]);

  useEffect(() => {
    if (!completed) stepHeadingRef.current?.focus();
  }, [completed, step]);

  const categoryLabel = categoryOptions.find((option) => option.value === draft.categorySlug)?.label ?? "";

  const inventorySummary = useMemo(() => {
    const validPrices = variants
      .map((variant) => moneyPaise(variant.price))
      .filter((value): value is number => value !== null && value > 0)
      .map((value) => value / 100);
    return {
      units: variants.reduce((sum, variant) => sum + (canonicalStock(variant.openingStock) ?? 0), 0),
      minimumPrice: validPrices.length ? Math.min(...validPrices) : 0,
      maximumPrice: validPrices.length ? Math.max(...validPrices) : 0,
    };
  }, [variants]);

  function updateDraft<K extends keyof ProductDraft>(field: K, value: ProductDraft[K]) {
    setDraft((current) => {
      const next = { ...current, [field]: value };
      if (field === "name" && !slugEdited) next.slug = slugify(String(value));
      return next;
    });
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function updateVariant(index: number, field: keyof Omit<VariantDraft, "key">, value: string) {
    setVariants((current) => current.map((variant, variantIndex) => (
      variantIndex === index ? { ...variant, [field]: value } : variant
    )));
    const errorKey = `variant-${index}-${field}`;
    setErrors((current) => {
      if (!current[errorKey]) return current;
      const next = { ...current };
      delete next[errorKey];
      return next;
    });
  }

  function validateStep(targetStep: Step): FieldErrors {
    const next: FieldErrors = {};

    if (targetStep === 1 || targetStep === 4) {
      const nameLength = draft.name.trim().length;
      if (nameLength < 3 || nameLength > 160) next.name = "Enter a product name from 3 to 160 characters.";
      if (draft.slug.length > 100 || !slugPattern.test(draft.slug)) {
        next.slug = "Use no more than 100 lowercase letters, numbers and single hyphens.";
      }
      if (!draft.categorySlug || draft.categorySlug.length > 100 || !slugPattern.test(draft.categorySlug)) {
        next.categorySlug = "Choose a valid category.";
      }
      if (!collectionOptions.some((collection) => collection.value === draft.collection)) {
        next.collection = "Choose an existing catalogue collection.";
      }
      const collectionSlugs = draft.collection ? [draft.collection] : [];
      if (derivedTags(draft.categorySlug, draft.occasion, collectionSlugs).length > 30) {
        next.collection = "The category, occasion and collection may create no more than 30 catalogue tags.";
      }
      if (!draft.occasion) next.occasion = "Choose the main occasion.";
    }

    if (targetStep === 2 || targetStep === 4) {
      const descriptionLength = draft.description.trim().length;
      if (descriptionLength < 40 || descriptionLength > 10_000) next.description = "Describe the silhouette, detail and fit in 40–10,000 characters.";
      const fabricLength = draft.fabric.trim().length;
      if (fabricLength < 3 || fabricLength > 120) next.fabric = "Add fabric or construction details in 3–120 characters.";
      const fitLength = draft.fit.trim().length;
      if (fitLength < 2 || fitLength > 200) next.fit = "Describe the fit or silhouette in 2–200 characters.";
      const careLength = draft.care.trim().length;
      if (careLength === 0 || careLength > 240) next.care = "Add care instructions in no more than 240 characters.";
      if (!primaryImage?.upload || primaryState !== "ready") next.primaryImage = "Upload a primary catalogue image before continuing.";
      if (alternateState === "uploading") next.alternateImage = "Wait for the alternate image upload to finish.";
      if (alternateState === "error") next.alternateImage = "Remove or replace the alternate image that failed to upload.";
    }

    if (targetStep === 3 || targetStep === 4) {
      if (variants.length === 0) next.variants = "Add at least one sellable variant.";
      if (variants.length > maximumVariants) next.variants = `A product may have no more than ${maximumVariants} variants.`;
      const seenSkus = new Set<string>();
      const seenOptions = new Set<string>();
      const distinctSizes = new Set<string>();
      const distinctColours = new Set<string>();
      variants.forEach((variant, index) => {
        if (!skuPattern.test(variant.sku)) {
          next[`variant-${index}-sku`] = "Use 3–64 uppercase letters, numbers, dots, underscores or hyphens; start with a letter or number.";
        } else if (seenSkus.has(variant.sku)) {
          next[`variant-${index}-sku`] = "Every variant needs a unique SKU.";
        }
        seenSkus.add(variant.sku);
        if (!variant.size) next[`variant-${index}-size`] = "Choose a size.";
        else distinctSizes.add(variant.size);
        const colourName = variant.colorName.trim();
        if (colourName.length < 1 || colourName.length > 50) {
          next[`variant-${index}-colorName`] = "Enter a colour name up to 50 characters.";
        }
        if (!colourHexPattern.test(variant.colorHex)) next[`variant-${index}-colorHex`] = "Use a 6-digit hex colour.";
        if (variant.size && colourName) {
          const colourId = normalizeProductColourId(colourName, variant.colorHex);
          distinctColours.add(colourId);
          const optionKey = `${variant.size}\u0000${colourId}`;
          if (seenOptions.has(optionKey)) {
            next[`variant-${index}-colorName`] = "Every size and colour combination must be unique.";
          }
          seenOptions.add(optionKey);
        }
        const priceValue = moneyPaise(variant.price);
        if (priceValue === null || priceValue <= 0) {
          next[`variant-${index}-price`] = "Enter a price above ₹0 with no more than 2 decimal places.";
        }
        const compareValue = variant.compareAtPrice ? moneyPaise(variant.compareAtPrice) : null;
        if (variant.compareAtPrice && (compareValue === null || priceValue === null || compareValue <= priceValue)) {
          next[`variant-${index}-compareAtPrice`] = "Compare-at price must be above the selling price.";
        }
        if (canonicalStock(variant.openingStock) === null) {
          next[`variant-${index}-openingStock`] = "Enter digits only, from 0 to 1,000,000, without decimals or exponents.";
        }
      });
      if (distinctSizes.size > 7) next.variants = "A product may use no more than 7 distinct sizes.";
      if (distinctColours.size > 20) next.variants = "A product may use no more than 20 distinct colours.";
    }

    return next;
  }

  function firstInvalidStep(allErrors: FieldErrors): Step {
    const keys = Object.keys(allErrors);
    if (keys.some((key) => ["name", "slug", "categorySlug", "collection", "occasion"].includes(key))) return 1;
    if (keys.some((key) => ["description", "fabric", "fit", "care", "primaryImage", "alternateImage"].includes(key))) return 2;
    return 3;
  }

  function moveTo(nextStep: Step) {
    if (pendingCreatedDraft && nextStep < 4) {
      setGlobalError(
        "This draft is already saved. Retry publication or return to the catalogue before changing product details.",
      );
      return;
    }
    if (nextStep > step) {
      const nextErrors = validateStep(step);
      if (Object.keys(nextErrors).length > 0) {
        setErrors(nextErrors);
        setGlobalError("Complete the highlighted fields before continuing.");
        window.setTimeout(() => document.querySelector<HTMLElement>(
          "[data-validation-invalid='true'], [aria-invalid='true']",
        )?.focus(), 0);
        return;
      }
    }
    setErrors({});
    setGlobalError(null);
    setStep(nextStep);
    window.setTimeout(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
  }

  async function selectImage(event: ChangeEvent<HTMLInputElement>, slot: ProductImageSlot) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const errorKey = slot === "primary" ? "primaryImage" : "alternateImage";
    const setState = slot === "primary" ? setPrimaryState : setAlternateState;
    const setImage = slot === "primary" ? setPrimaryImage : setAlternateImage;
    const generation = uploadGeneration.current[slot] + 1;
    uploadGeneration.current[slot] = generation;
    const previousImage = slot === "primary" ? primaryImage : alternateImage;
    if (previousImage?.localUrl) {
      URL.revokeObjectURL(previousImage.localUrl);
      localUrls.current.delete(previousImage.localUrl);
    }
    setImage(null);

    if (!new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]).has(file.type)) {
      setErrors((current) => ({ ...current, [errorKey]: "Choose a JPG, PNG, WebP or AVIF image." }));
      setState("error");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setErrors((current) => ({ ...current, [errorKey]: "Choose an image smaller than 12 MB." }));
      setState("error");
      return;
    }

    const localUrl = URL.createObjectURL(file);
    localUrls.current.add(localUrl);
    setImage({ fileName: file.name, upload: null, previewUrl: localUrl, localUrl });
    setState("uploading");
    setErrors((current) => {
      const next = { ...current };
      delete next[errorKey];
      return next;
    });

    try {
      const uploaded = await onUploadImage(file, slot);
      if (uploadGeneration.current[slot] !== generation) {
        URL.revokeObjectURL(localUrl);
        localUrls.current.delete(localUrl);
        return;
      }
      if (!uploaded.url.trim()) throw new Error("The image upload did not return a media URL.");
      setImage({ fileName: file.name, upload: uploaded, previewUrl: localUrl, localUrl });
      setState("ready");
    } catch (uploadError) {
      if (uploadGeneration.current[slot] !== generation) {
        URL.revokeObjectURL(localUrl);
        localUrls.current.delete(localUrl);
        return;
      }
      setState("error");
      setErrors((current) => ({ ...current, [errorKey]: readError(uploadError) }));
    }
  }

  function removeImage(slot: ProductImageSlot) {
    uploadGeneration.current[slot] += 1;
    const current = slot === "primary" ? primaryImage : alternateImage;
    if (current?.localUrl) {
      URL.revokeObjectURL(current.localUrl);
      localUrls.current.delete(current.localUrl);
    }
    if (slot === "primary") {
      setPrimaryImage(null);
      setPrimaryState("idle");
    } else {
      setAlternateImage(null);
      setAlternateState("idle");
    }
  }

  function addVariant() {
    if (variants.length >= maximumVariants) {
      setErrors((current) => ({ ...current, variants: `A product may have no more than ${maximumVariants} variants.` }));
      return;
    }
    setVariants((current) => [...current, makeVariant(current.length)]);
    window.setTimeout(() => document.querySelector<HTMLInputElement>(`#new-variant-${variants.length}-sku`)?.focus(), 0);
  }

  function removeVariant(index: number) {
    if (variants.length === 1) {
      setErrors((current) => ({ ...current, variants: "A product must keep at least one variant." }));
      return;
    }
    setVariants((current) => current.filter((_, variantIndex) => variantIndex !== index));
    setErrors({});
  }

  function duplicateVariant(index: number) {
    if (variants.length >= maximumVariants) {
      setErrors((current) => ({ ...current, variants: `A product may have no more than ${maximumVariants} variants.` }));
      return;
    }
    const source = variants[index];
    const copy: VariantDraft = {
      ...source,
      key: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      sku: "",
      size: "",
      openingStock: "0",
    };
    setVariants((current) => [...current.slice(0, index + 1), copy, ...current.slice(index + 1)]);
  }

  async function submit(status: "draft" | "active") {
    const allErrors = validateStep(4);
    if (Object.keys(allErrors).length > 0) {
      const invalidStep = firstInvalidStep(allErrors);
      setErrors(allErrors);
      setGlobalError("This product is not ready yet. Complete the highlighted fields before saving.");
      setStep(invalidStep);
      window.setTimeout(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
      return;
    }
    if (!primaryImage) return;

    setSubmitting(status);
    setGlobalError(null);
    let hasSafeDraft = Boolean(pendingCreatedDraft);
    try {
      const created = pendingCreatedDraft ?? await onSubmit({
        name: draft.name.trim(),
        slug: draft.slug,
        description: draft.description.trim(),
        categorySlug: draft.categorySlug,
        categoryName: categoryLabel,
        collectionSlugs: [draft.collection],
        occasions: [draft.occasion],
        fabric: draft.fabric.trim(),
        fit: draft.fit.trim(),
        care: draft.care.trim(),
        badge: draft.badge || null,
        tags: derivedTags(draft.categorySlug, draft.occasion, [draft.collection]),
        media: [primaryImage, alternateImage]
          .filter((image): image is ImageDraft => Boolean(image?.upload))
          .map((image, index) => ({
            id: image.upload?.id ?? "",
            url: image.upload?.url ?? "",
            alt: index === 0 ? `${draft.name.trim()}, primary view` : `${draft.name.trim()}, alternate view`,
            width: image.upload?.width ?? 0,
            height: image.upload?.height ?? 0,
            position: index === 0 ? 0 : 1,
          })),
        variants: variants.map((variant) => ({
          sku: variant.sku,
          size: variant.size,
          colour: {
            name: variant.colorName.trim(),
            hex: variant.colorHex.toUpperCase(),
          },
          pricePaise: moneyPaise(variant.price) ?? 0,
          compareAtPricePaise: variant.compareAtPrice ? moneyPaise(variant.compareAtPrice) : null,
          openingStock: canonicalStock(variant.openingStock) ?? 0,
          active: true,
        })),
      }, createIdempotencyKey);
      hasSafeDraft = true;
      setPendingCreatedDraft(created);
      const finalProduct = status === "active" ? await onPublishProduct(created.id) : created;
      setCompleted(finalProduct);
      onComplete?.(finalProduct);
    } catch (submitError) {
      setGlobalError(
        status === "active" && hasSafeDraft
          ? `The draft is safely saved, but publication did not finish. Retry Publish product; this will not create a duplicate. ${readError(submitError)}`
          : readError(submitError),
      );
    } finally {
      setSubmitting(null);
    }
  }

  function confirmCancel() {
    const hasWork = draft.name || draft.description || primaryImage || variants.some((variant) => variant.sku || variant.price);
    if (hasWork && !window.confirm("Discard this new product draft? Uploaded media may remain in the media library.")) return;
    onCancel();
  }

  if (completed) {
    return (
      <section
        className="product-creation-workspace creation-complete"
        aria-labelledby="creation-complete-title"
        aria-live="polite"
        ref={completionRef}
        tabIndex={-1}
      >
        <div className="creation-complete-mark" aria-hidden="true">L</div>
        <p className="eyebrow">CATALOGUE / PRODUCT CREATED</p>
        <h1 id="creation-complete-title">Ready for<br />the atelier.</h1>
        <p>
          <strong>{completed.name}</strong> was saved as {completed.status === "active" ? "published" : "a draft"}.
          Its variants and opening stock are now ready for catalogue operations.
        </p>
        <button type="button" className="creation-primary-action" onClick={onCancel}>Return to catalogue <span aria-hidden="true">→</span></button>
      </section>
    );
  }

  return (
    <section className="product-creation-workspace" aria-labelledby="creation-title" ref={topRef}>
      <header className="creation-heading">
        <div>
          <button className="workspace-back" type="button" onClick={confirmCancel}>← Return to catalogue</button>
          <p className="eyebrow">CATALOGUE / NEW PRODUCT</p>
          <h1 id="creation-title">Create a<br />new piece.</h1>
        </div>
        <p className="creation-heading-note">Real imagery, sellable variants and opening stock—assembled into one customer-ready product.</p>
      </header>

      <nav className="creation-steps" aria-label="New product progress">
        {steps.map((item) => (
          <button
            key={item.number}
            type="button"
            className={item.number === step ? "is-active" : item.number < step ? "is-complete" : undefined}
            onClick={() => item.number <= step && moveTo(item.number)}
            aria-current={item.number === step ? "step" : undefined}
            disabled={item.number > step || Boolean(pendingCreatedDraft)}
          >
            <span>0{item.number}</span>
            <strong>{item.short}</strong>
            <i aria-hidden="true">{item.number < step ? "✓" : "—"}</i>
          </button>
        ))}
      </nav>

      <div className="creation-stage-heading">
        <span>STEP 0{step} / 04</span>
        <h2 ref={stepHeadingRef} tabIndex={-1}>{steps[step - 1].title}</h2>
        <p>{step === 1
          ? "Give the piece a clear customer-facing identity and place it in the right edit."
          : step === 2
            ? "Tell the product story and map the exact images customers will see."
            : step === 3
              ? "Each size and colour is an individual sellable SKU with its own opening stock."
              : "Check every customer-facing and operational detail before it enters the catalogue."}</p>
      </div>

      {globalError ? <p className="creation-error-summary" role="alert">{globalError}</p> : null}

      {step === 1 ? (
        <div className="creation-form-grid creation-identity-panel">
          <label className="creation-field creation-field-wide">
            <span>Product name</span>
            <input
              name="productName"
              value={draft.name}
              onChange={(event) => updateDraft("name", event.target.value)}
              placeholder="e.g. Noor Zari Drape Saree"
              minLength={3}
              maxLength={160}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? fieldErrorId("name") : "product-name-note"}
              required
            />
            <small className="creation-field-note" id="product-name-note">Use the exact name customers will search for.</small>
            <ErrorText field="name" errors={errors} />
          </label>
          <label className="creation-field">
            <span>URL slug</span>
            <div className="creation-prefix-input"><em>lumiere.local/product/</em><input
              name="slug"
              value={draft.slug}
              onChange={(event) => {
                setSlugEdited(true);
                updateDraft("slug", slugify(event.target.value));
              }}
              placeholder="noor-zari-drape-saree"
              maxLength={100}
              aria-invalid={Boolean(errors.slug)}
              aria-describedby={errors.slug ? fieldErrorId("slug") : undefined}
              required
            /></div>
            <ErrorText field="slug" errors={errors} />
          </label>
          <label className="creation-field">
            <span>Category</span>
            <select
              name="category"
              value={draft.categorySlug}
              onChange={(event) => updateDraft("categorySlug", event.target.value)}
              aria-invalid={Boolean(errors.categorySlug)}
              aria-describedby={errors.categorySlug ? fieldErrorId("categorySlug") : undefined}
              required
            >
              <option value="">Select category</option>
              {categoryOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
            <ErrorText field="categorySlug" errors={errors} />
          </label>
          <label className="creation-field">
            <span>Collection</span>
            <select
              name="collection"
              value={draft.collection}
              onChange={(event) => updateDraft("collection", event.target.value)}
              aria-invalid={Boolean(errors.collection)}
              aria-describedby={errors.collection ? fieldErrorId("collection") : undefined}
              required
            >
              <option value="">Select collection</option>
              {collectionOptions.map((collection) => (
                <option key={collection.value} value={collection.value}>{collection.label}</option>
              ))}
            </select>
            <ErrorText field="collection" errors={errors} />
          </label>
          <label className="creation-field">
            <span>Occasion</span>
            <select
              name="occasion"
              value={draft.occasion}
              onChange={(event) => updateDraft("occasion", event.target.value)}
              aria-invalid={Boolean(errors.occasion)}
              aria-describedby={errors.occasion ? fieldErrorId("occasion") : undefined}
              required
            >
              <option value="">Select main occasion</option>
              {occasionOptions.map((occasion) => <option key={occasion.value} value={occasion.value}>{occasion.label}</option>)}
            </select>
            <ErrorText field="occasion" errors={errors} />
          </label>
          <label className="creation-field">
            <span>Catalogue badge</span>
            <select
              name="badge"
              value={draft.badge}
              onChange={(event) => updateDraft("badge", event.target.value as ProductDraft["badge"])}
            >
              <option value="">No badge</option>
              <option value="new">New</option>
              <option value="bestseller">Bestseller</option>
              <option value="limited">Limited</option>
            </select>
          </label>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="creation-story-layout">
          <div className="creation-copy-fields">
            <label className="creation-field">
              <span>Product description</span>
              <textarea
                name="description"
                value={draft.description}
                onChange={(event) => updateDraft("description", event.target.value)}
                placeholder="Describe the silhouette, handwork, fall and the feeling of wearing it…"
                minLength={40}
                maxLength={10_000}
                rows={7}
                aria-invalid={Boolean(errors.description)}
                aria-describedby={errors.description ? fieldErrorId("description") : "description-count"}
                required
              />
              <small className="creation-field-note" id="description-count">{draft.description.trim().length} / 10,000 characters · minimum 40</small>
              <ErrorText field="description" errors={errors} />
            </label>
            <label className="creation-field">
              <span>Fabric and construction</span>
              <input
                name="fabric"
                value={draft.fabric}
                onChange={(event) => updateDraft("fabric", event.target.value)}
                placeholder="e.g. Silk-organza with hand-applied zari"
                maxLength={120}
                aria-invalid={Boolean(errors.fabric)}
                aria-describedby={errors.fabric ? fieldErrorId("fabric") : undefined}
                required
              />
              <ErrorText field="fabric" errors={errors} />
            </label>
            <label className="creation-field">
              <span>Fit and silhouette</span>
              <input
                name="fit"
                value={draft.fit}
                onChange={(event) => updateDraft("fit", event.target.value)}
                placeholder="e.g. Relaxed A-line fit, ankle length"
                maxLength={200}
                aria-invalid={Boolean(errors.fit)}
                aria-describedby={errors.fit ? fieldErrorId("fit") : undefined}
                required
              />
              <ErrorText field="fit" errors={errors} />
            </label>
            <label className="creation-field">
              <span>Care instructions</span>
              <textarea
                name="careInstructions"
                value={draft.care}
                onChange={(event) => updateDraft("care", event.target.value)}
                placeholder="Dry clean only, Store folded in muslin"
                rows={3}
                maxLength={240}
                aria-invalid={Boolean(errors.care)}
                aria-describedby={errors.care ? fieldErrorId("care") : "care-note"}
                required
              />
              <small className="creation-field-note" id="care-note">Include cleaning, ironing and storage guidance where relevant.</small>
              <ErrorText field="care" errors={errors} />
            </label>
          </div>

          <section className="creation-media-panel" aria-labelledby="creation-media-title">
            <header><span>PRODUCT PHOTOGRAPHY</span><strong id="creation-media-title">Upload final imagery</strong></header>
            <ImagePicker
              slot="primary"
              label="Primary image"
              image={primaryImage}
              state={primaryState}
              required
              error={errors.primaryImage}
              onChange={(event) => void selectImage(event, "primary")}
              onRemove={() => removeImage("primary")}
            />
            <ImagePicker
              slot="alternate"
              label="Alternate image"
              image={alternateImage}
              state={alternateState}
              error={errors.alternateImage}
              onChange={(event) => void selectImage(event, "alternate")}
              onRemove={() => removeImage("alternate")}
            />
            <p className="creation-media-guidance">Portrait 4:5 recommended · full model visible · 1600 px tall recommended · no text overlays · 12 MB maximum</p>
          </section>
        </div>
      ) : null}

      {step === 3 ? (
        <section className="creation-variants" aria-labelledby="creation-variants-title">
          <header>
            <div><span>SELLABLE INVENTORY</span><h3 id="creation-variants-title">Variant matrix</h3></div>
            <div><strong>{variants.length}</strong><small>VARIANTS</small><strong>{inventorySummary.units}</strong><small>OPENING UNITS</small></div>
          </header>
          {errors.variants ? <p className="creation-field-error variant-general-error" id={fieldErrorId("variants")}>{errors.variants}</p> : null}
          <div className="creation-variant-list">
            {variants.map((variant, index) => (
              <article className="creation-variant-card" key={variant.key}>
                <header>
                  <span>VARIANT {String(index + 1).padStart(2, "0")}</span>
                  <div>
                    <button type="button" onClick={() => duplicateVariant(index)} disabled={variants.length >= maximumVariants}>Duplicate</button>
                    <button type="button" onClick={() => removeVariant(index)} aria-label={`Remove variant ${index + 1}`}>Remove</button>
                  </div>
                </header>
                <div className="creation-variant-grid">
                  <label className="creation-field variant-sku">
                    <span>SKU</span>
                    <input
                      id={`new-variant-${index}-sku`}
                      aria-label={`SKU ${index + 1}`}
                      value={variant.sku}
                      onChange={(event) => updateVariant(index, "sku", normaliseSku(event.target.value))}
                      placeholder="LUM-NEW-WINE-M"
                      maxLength={64}
                      aria-invalid={Boolean(errors[`variant-${index}-sku`])}
                      aria-describedby={errors[`variant-${index}-sku`] ? fieldErrorId(`variant-${index}-sku`) : undefined}
                      required
                    />
                    <ErrorText field={`variant-${index}-sku`} errors={errors} />
                  </label>
                  <label className="creation-field">
                    <span>Size</span>
                    <select
                      aria-label={`Size ${index + 1}`}
                      value={variant.size}
                      onChange={(event) => updateVariant(index, "size", event.target.value)}
                      aria-invalid={Boolean(errors[`variant-${index}-size`])}
                      aria-describedby={errors[`variant-${index}-size`] ? fieldErrorId(`variant-${index}-size`) : undefined}
                      required
                    >
                      <option value="">Select</option>
                      {sizeOptions.map((size) => <option key={size} value={size}>{size}</option>)}
                    </select>
                    <ErrorText field={`variant-${index}-size`} errors={errors} />
                  </label>
                  <label className="creation-field variant-colour-name">
                    <span>Colour name</span>
                    <input
                      aria-label={`Colour name ${index + 1}`}
                      value={variant.colorName}
                      onChange={(event) => updateVariant(index, "colorName", event.target.value)}
                      placeholder="Midnight wine"
                      maxLength={50}
                      aria-invalid={Boolean(errors[`variant-${index}-colorName`])}
                      aria-describedby={errors[`variant-${index}-colorName`] ? fieldErrorId(`variant-${index}-colorName`) : undefined}
                      required
                    />
                    <ErrorText field={`variant-${index}-colorName`} errors={errors} />
                  </label>
                  <label className="creation-field variant-colour-hex">
                    <span>Colour hex</span>
                    <div className="creation-colour-input">
                      <input
                        type="color"
                        aria-label={`Colour swatch ${index + 1}`}
                        value={variant.colorHex}
                        onChange={(event) => updateVariant(index, "colorHex", event.target.value.toUpperCase())}
                      />
                      <input
                        aria-label={`Colour hex ${index + 1}`}
                        value={variant.colorHex}
                        onChange={(event) => updateVariant(index, "colorHex", event.target.value.toUpperCase().slice(0, 7))}
                        maxLength={7}
                        aria-invalid={Boolean(errors[`variant-${index}-colorHex`])}
                        aria-describedby={errors[`variant-${index}-colorHex`] ? fieldErrorId(`variant-${index}-colorHex`) : undefined}
                        required
                      />
                    </div>
                    <ErrorText field={`variant-${index}-colorHex`} errors={errors} />
                  </label>
                  <label className="creation-field">
                    <span>Price</span>
                    <div className="creation-money-input"><em>₹</em><input
                      type="text"
                      inputMode="decimal"
                      aria-label={`Price ${index + 1}`}
                      value={variant.price}
                      onChange={(event) => updateVariant(index, "price", event.target.value)}
                      placeholder="8990"
                      pattern="(?:0|[1-9][0-9]*)(?:\.[0-9]{1,2})?"
                      maxLength={17}
                      aria-invalid={Boolean(errors[`variant-${index}-price`])}
                      aria-describedby={errors[`variant-${index}-price`] ? fieldErrorId(`variant-${index}-price`) : undefined}
                      required
                    /></div>
                    <ErrorText field={`variant-${index}-price`} errors={errors} />
                  </label>
                  <label className="creation-field">
                    <span>Compare-at price</span>
                    <div className="creation-money-input"><em>₹</em><input
                      type="text"
                      inputMode="decimal"
                      aria-label={`Compare-at price ${index + 1}`}
                      value={variant.compareAtPrice}
                      onChange={(event) => updateVariant(index, "compareAtPrice", event.target.value)}
                      placeholder="Optional"
                      pattern="(?:0|[1-9][0-9]*)(?:\.[0-9]{1,2})?"
                      maxLength={17}
                      aria-invalid={Boolean(errors[`variant-${index}-compareAtPrice`])}
                      aria-describedby={errors[`variant-${index}-compareAtPrice`] ? fieldErrorId(`variant-${index}-compareAtPrice`) : undefined}
                    /></div>
                    <ErrorText field={`variant-${index}-compareAtPrice`} errors={errors} />
                  </label>
                  <label className="creation-field">
                    <span>Opening stock</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label={`Opening stock ${index + 1}`}
                      value={variant.openingStock}
                      onChange={(event) => updateVariant(index, "openingStock", event.target.value)}
                      pattern="[0-9]*"
                      maxLength={7}
                      aria-invalid={Boolean(errors[`variant-${index}-openingStock`])}
                      aria-describedby={errors[`variant-${index}-openingStock`] ? fieldErrorId(`variant-${index}-openingStock`) : undefined}
                      required
                    />
                    <ErrorText field={`variant-${index}-openingStock`} errors={errors} />
                  </label>
                </div>
              </article>
            ))}
          </div>
          <button className="add-variant-button" type="button" onClick={addVariant} disabled={variants.length >= maximumVariants}><span aria-hidden="true">＋</span> {variants.length >= maximumVariants ? "Variant limit reached" : "Add another variant"}</button>
        </section>
      ) : null}

      {step === 4 ? (
        <div className="creation-review">
          <section className="creation-review-visual" aria-label="Product media review">
            {primaryImage ? <img src={primaryImage.previewUrl} alt={`${draft.name}, primary preview`} /> : null}
            {alternateImage ? <img src={alternateImage.previewUrl} alt={`${draft.name}, alternate preview`} /> : null}
            <span>{categoryLabel} / {draft.occasion}</span>
          </section>
          <div className="creation-review-details">
            <section>
              <span>PRODUCT IDENTITY</span>
              <h3>{draft.name}</h3>
              <p>{draft.description}</p>
              <dl>
                <div><dt>URL</dt><dd>/product/{draft.slug}</dd></div>
                <div><dt>Collections</dt><dd>{draft.collection}</dd></div>
                <div><dt>Fabric</dt><dd>{draft.fabric}</dd></div>
                <div><dt>Care</dt><dd>{draft.care}</dd></div>
              </dl>
            </section>
            <section className="creation-review-stock">
              <span>COMMERCIAL SUMMARY</span>
              <div>
                <article><small>VARIANTS</small><strong>{variants.length}</strong></article>
                <article><small>OPENING UNITS</small><strong>{inventorySummary.units}</strong></article>
                <article><small>PRICE RANGE</small><strong>{inventorySummary.minimumPrice === inventorySummary.maximumPrice
                  ? formatMoney(inventorySummary.minimumPrice)
                  : `${formatMoney(inventorySummary.minimumPrice)}–${formatMoney(inventorySummary.maximumPrice)}`}</strong></article>
              </div>
              <div className="creation-review-variants">
                {variants.map((variant, index) => (
                  <div key={variant.key}>
                    <i style={{ background: variant.colorHex }} aria-hidden="true" />
                    <span>{variant.size} · {variant.colorName}</span>
                    <code>{variant.sku}</code>
                    <strong>{formatMoney(Number(variant.price))}</strong>
                    <em>{variant.openingStock} units</em>
                    <button type="button" onClick={() => moveTo(3)} disabled={Boolean(pendingCreatedDraft)} aria-label={`Edit variant ${index + 1}`}>Edit</button>
                  </div>
                ))}
              </div>
            </section>
            <section className="creation-publish-choice" aria-labelledby="publish-choice-title">
              <span>FINAL ACTION</span>
              <h3 id="publish-choice-title">Choose how this piece enters the catalogue.</h3>
              <div>
                <button type="button" onClick={() => void submit("draft")} disabled={Boolean(submitting)}>
                  <small>KEEP PRIVATE</small><strong>{submitting === "draft" ? "Saving…" : "Save draft"}</strong><em>Continue editing before customers see it.</em>
                </button>
                <button className="is-publish" type="button" onClick={() => void submit("active")} disabled={Boolean(submitting)}>
                  <small>GO LIVE</small><strong>{submitting === "active" ? "Publishing…" : "Publish product"}</strong><em>Make it visible in the customer catalogue now.</em>
                </button>
              </div>
            </section>
          </div>
        </div>
      ) : null}

      <footer className="creation-footer">
        <span>STEP {step} OF 4</span>
        <div>
          {step > 1 ? <button type="button" onClick={() => moveTo((step - 1) as Step)} disabled={Boolean(submitting) || Boolean(pendingCreatedDraft)}>Back</button> : null}
          {step < 4 ? <button className="creation-primary-action" type="button" onClick={() => moveTo((step + 1) as Step)} disabled={primaryState === "uploading" || alternateState === "uploading"}>Continue <span aria-hidden="true">→</span></button> : null}
        </div>
      </footer>
    </section>
  );
}

type ImagePickerProps = {
  slot: ProductImageSlot;
  label: string;
  image: ImageDraft | null;
  state: UploadState;
  required?: boolean;
  error?: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
};

function ImagePicker({ slot, label, image, state, required = false, error, onChange, onRemove }: ImagePickerProps) {
  const inputId = `new-product-${slot}-image`;
  const errorId = fieldErrorId(`${slot}Image`);
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div className={`creation-image-picker has-${state}`}>
      {image ? (
        <figure>
          <img src={image.previewUrl} alt={`${label} preview`} />
          <figcaption>
            <span>{state === "uploading" ? "Uploading…" : state === "ready" ? "Upload complete" : "Upload needs attention"}</span>
            <strong>{image.fileName}</strong>
          </figcaption>
          <button type="button" onClick={onRemove} aria-label={`Remove ${label.toLowerCase()}`}>Remove</button>
        </figure>
      ) : (
        <button
          className="creation-image-trigger"
          type="button"
          onClick={() => inputRef.current?.click()}
          aria-label={`Choose ${label.toLowerCase()}`}
          data-validation-invalid={error ? "true" : undefined}
          aria-describedby={error ? errorId : undefined}
        >
          <span aria-hidden="true">＋</span>
          <strong>{label}{required ? " *" : ""}</strong>
          <small>{required ? "Required storefront image" : "Optional second view"}</small>
        </button>
      )}
      <input
        ref={inputRef}
        id={inputId}
        className="creation-file-input"
        type="file"
        tabIndex={-1}
        accept="image/jpeg,image/png,image/webp,image/avif"
        aria-label={label}
        onChange={onChange}
      />
      {image ? (
        <button
          className="creation-replace-image"
          type="button"
          onClick={() => inputRef.current?.click()}
          data-validation-invalid={error ? "true" : undefined}
          aria-describedby={error ? errorId : undefined}
        >
          Replace {label.toLowerCase()}
        </button>
      ) : null}
      {error ? <small className="creation-field-error" id={errorId} role="alert">{error}</small> : null}
      <span className="sr-only" role="status" aria-live="polite">
        {state === "uploading" ? `${label} upload in progress.` : state === "ready" ? `${label} upload complete.` : ""}
      </span>
    </div>
  );
}
