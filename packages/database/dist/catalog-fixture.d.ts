export type CatalogColor = {
    id: string;
    name: string;
    value: string;
};
export type CatalogProduct = {
    id: string;
    slug: string;
    name: string;
    category: string;
    categoryLabel: string;
    price: number;
    compareAt?: number;
    badge?: "New" | "Bestseller" | "Limited";
    image: string;
    alternateImage?: string;
    colors: CatalogColor[];
    sizes: string[];
    occasions: string[];
    tags: string[];
    fabric: string;
    fit: string;
    care: string;
    description: string;
};
export type CatalogCollection = {
    slug: string;
    name: string;
    eyebrow: string;
    description: string;
    image: string;
};
export type CatalogFixture = {
    products: CatalogProduct[];
    collections: CatalogCollection[];
};
export declare function loadCatalogFixture(inputPath?: string): Promise<CatalogFixture>;
//# sourceMappingURL=catalog-fixture.d.ts.map