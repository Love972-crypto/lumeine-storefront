import { createHash } from "node:crypto";
const publishedAt = new Date("2026-07-01T00:00:00.000Z");
export function deterministicId(value) {
    const hash = createHash("sha256").update(`lumeine:${value}`).digest("hex");
    return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-5${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}
function skuPart(value) {
    return value
        .normalize("NFKD")
        .replace(/[^a-zA-Z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .toUpperCase();
}
function mediaStorageKey(url) {
    return url.replace(/^\//, "").replace(/\?.*$/, "");
}
const permissionKeys = [
    "catalogue.read",
    "catalogue.write",
    "inventory.read",
    "inventory.write",
    "orders.read",
    "orders.write",
    "refunds.create",
    "shipments.create",
    "customers.read",
    "admins.manage",
    "settings.manage",
    "audit.read",
];
const roleDefinitions = {
    owner: permissionKeys,
    manager: permissionKeys.filter((key) => key !== "admins.manage"),
    catalogue: ["catalogue.read", "catalogue.write", "inventory.read"],
    fulfilment: [
        "catalogue.read",
        "inventory.read",
        "inventory.write",
        "orders.read",
        "orders.write",
        "shipments.create",
        "customers.read",
    ],
    support: ["catalogue.read", "orders.read", "orders.write", "customers.read"],
};
export function buildSeedPlan(fixture, initialStock = 8) {
    if (!Number.isSafeInteger(initialStock) || initialStock < 0) {
        throw new Error("Initial stock must be a non-negative integer");
    }
    const categoryLabels = new Map();
    for (const product of fixture.products) {
        categoryLabels.set(product.category, product.categoryLabel);
    }
    const categoryRows = [...categoryLabels.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([slug, name], sortOrder) => ({
        id: deterministicId(`category:${slug}`),
        slug,
        name,
        sortOrder,
        status: "active",
        description: `${name} in the LUMEINE catalogue.`,
    }));
    const categoryIdBySlug = new Map(categoryRows.map((row) => [row.slug, row.id]));
    const productRows = [];
    const variantRows = [];
    const mediaRows = [];
    const tagRows = [];
    const inventoryRows = [];
    const inventoryMovementRows = [];
    const productIdByReference = new Map();
    fixture.products.forEach((product, productIndex) => {
        const productId = deterministicId(`product:${product.id}`);
        productIdByReference.set(product.id, productId);
        const categoryId = categoryIdBySlug.get(product.category);
        if (!categoryId) {
            throw new Error(`Missing category for ${product.id}`);
        }
        productRows.push({
            id: productId,
            externalReference: product.id,
            categoryId,
            slug: product.slug,
            name: product.name,
            description: product.description,
            fabric: product.fabric,
            fit: product.fit,
            care: product.care,
            badge: product.badge?.toLowerCase(),
            status: "active",
            seoTitle: `${product.name} | LUMEINE`,
            seoDescription: product.description.slice(0, 320),
            publishedAt,
        });
        const media = [
            { role: "primary", url: product.image, suffix: "primary", order: 0 },
            ...(product.alternateImage
                ? [
                    {
                        role: "alternate",
                        url: product.alternateImage,
                        suffix: "alternate",
                        order: 1,
                    },
                ]
                : []),
        ];
        for (const item of media) {
            mediaRows.push({
                id: deterministicId(`media:${product.id}:${item.suffix}`),
                productId,
                kind: "image",
                role: item.role,
                url: item.url,
                storageKey: mediaStorageKey(item.url),
                altText: `${product.name} — ${item.role} view`,
                status: "ready",
                sortOrder: item.order,
                metadata: { source: "catalogue-seed" },
            });
        }
        for (const tag of [...new Set([...product.tags, ...product.occasions.map(skuPart)])]) {
            tagRows.push({ productId, tag: tag.toLowerCase() });
        }
        product.colors.forEach((color, colorIndex) => {
            product.sizes.forEach((size, sizeIndex) => {
                const variantId = deterministicId(`variant:${product.id}:${color.id}:${size}`);
                const sku = [skuPart(product.id), skuPart(color.id), skuPart(size)].join("-");
                variantRows.push({
                    id: variantId,
                    productId,
                    sku,
                    title: `${color.name} / ${size}`,
                    size,
                    colorCode: color.id,
                    colorName: color.name,
                    colorHex: color.value,
                    pricePaise: product.price * 100,
                    compareAtPricePaise: product.compareAt ? product.compareAt * 100 : null,
                    weightGrams: 500,
                    status: "active",
                    sortOrder: colorIndex * 100 + sizeIndex,
                    metadata: { sourceProductId: product.id, catalogueOrder: productIndex },
                });
                const inventoryId = deterministicId(`inventory:${variantId}`);
                inventoryRows.push({
                    id: inventoryId,
                    variantId,
                    onHand: initialStock,
                    reserved: 0,
                    safetyStock: 0,
                    lowStockThreshold: Math.min(3, initialStock),
                    version: 1,
                });
                inventoryMovementRows.push({
                    id: deterministicId(`inventory-movement:initial:${variantId}`),
                    variantId,
                    type: "initial",
                    quantityDelta: initialStock,
                    quantityBefore: 0,
                    quantityAfter: initialStock,
                    referenceType: "catalogue_seed",
                    referenceId: productId,
                    reason: "Deterministic opening inventory",
                    metadata: { seedVersion: 1 },
                });
            });
        });
    });
    const collectionRows = fixture.collections.map((collection, sortOrder) => ({
        id: deterministicId(`collection:${collection.slug}`),
        slug: collection.slug,
        name: collection.name,
        eyebrow: collection.eyebrow,
        description: collection.description,
        heroMediaUrl: collection.image,
        status: "active",
        sortOrder,
        publishedAt,
        seoTitle: `${collection.name} | LUMEINE`,
        seoDescription: collection.description.slice(0, 320),
    }));
    const collectionProductRows = [];
    for (const collection of fixture.collections) {
        const collectionId = deterministicId(`collection:${collection.slug}`);
        const matchingProducts = fixture.products.filter((product) => product.category === collection.slug || product.tags.includes(collection.slug));
        matchingProducts.forEach((product, sortOrder) => {
            const productId = productIdByReference.get(product.id);
            if (!productId)
                throw new Error(`Missing seeded product ${product.id}`);
            collectionProductRows.push({ collectionId, productId, sortOrder });
        });
    }
    const permissionRows = permissionKeys.map((key) => ({
        id: deterministicId(`permission:${key}`),
        key,
        description: `Allows ${key.replace(".", " ")}`,
    }));
    const roleRows = Object.keys(roleDefinitions).map((key) => ({
        id: deterministicId(`role:${key}`),
        key,
        name: key.charAt(0).toUpperCase() + key.slice(1),
        description: `LUMEINE ${key} role`,
        system: true,
    }));
    const rolePermissionRows = Object.entries(roleDefinitions).flatMap(([role, assignedPermissions]) => assignedPermissions.map((permission) => ({
        roleId: deterministicId(`role:${role}`),
        permissionId: deterministicId(`permission:${permission}`),
    })));
    const settingRows = [
        {
            key: "commerce.shipping.free_threshold_paise",
            value: 299_900,
            description: "Free standard shipping threshold in paise",
            public: true,
        },
        {
            key: "commerce.shipping.standard_fee_paise",
            value: 14_900,
            description: "Standard shipping charge below the threshold in paise",
            public: true,
        },
        {
            key: "commerce.checkout.enabled",
            value: false,
            description: "Production checkout kill switch",
            public: true,
        },
        {
            key: "commerce.shipment_creation.enabled",
            value: false,
            description: "Shipment creation kill switch",
            public: false,
        },
        {
            key: "commerce.currency",
            value: "INR",
            description: "Store currency",
            public: true,
        },
    ];
    return {
        categories: categoryRows,
        products: productRows,
        variants: variantRows,
        media: mediaRows,
        tags: tagRows,
        collections: collectionRows,
        collectionProducts: collectionProductRows,
        inventory: inventoryRows,
        inventoryMovements: inventoryMovementRows,
        roles: roleRows,
        permissions: permissionRows,
        rolePermissions: rolePermissionRows,
        settings: settingRows,
    };
}
//# sourceMappingURL=seed-plan.js.map