export type ProductColor = {
  id: string;
  name: string;
  value: string;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: "suit-sets" | "kurta-sets" | "lehengas" | "fusion" | "sarees";
  categoryLabel: string;
  price: number;
  compareAt?: number;
  badge?: "New" | "Bestseller" | "Limited";
  image: string;
  alternateImage?: string;
  colors: ProductColor[];
  sizes: string[];
  occasions: string[];
  tags: string[];
  fabric: string;
  fit: string;
  care: string;
  description: string;
};

const standardSizes = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];

export const products: Product[] = [
  {
    id: "lum-001",
    slug: "noor-zari-straight-suit",
    name: "Noor Zari Straight Suit",
    category: "suit-sets",
    categoryLabel: "Suit Sets",
    price: 8990,
    badge: "Bestseller",
    image: "/images/products/01-noor-straight-suit.webp",
    alternateImage: "/images/products/alt-01-noor-straight-suit.webp",
    colors: [
      { id: "plum", name: "Midnight Plum", value: "#21171D" },
      { id: "wine", name: "Wine", value: "#6B2F45" },
    ],
    sizes: standardSizes,
    occasions: ["Festive", "Wedding Guest"],
    tags: ["new-arrivals", "teen-edit", "festive-atelier"],
    fabric: "Silk chanderi with hand-finished zari embroidery",
    fit: "Straight, easy silhouette with a softly tailored shoulder",
    care: "Dry clean only. Store in the cotton garment bag provided.",
    description:
      "A midnight-plum straight suit traced with champagne zari, paired with fluid trousers and a weightless organza dupatta.",
  },
  {
    id: "lum-002",
    slug: "ziya-mulberry-anarkali",
    name: "Ziya Mulberry Anarkali",
    category: "suit-sets",
    categoryLabel: "Suit Sets",
    price: 12990,
    compareAt: 14990,
    badge: "Limited",
    image: "/images/products/02-ziya-anarkali.webp",
    alternateImage: "/images/products/alt-02-ziya-anarkali.webp",
    colors: [
      { id: "mulberry", name: "Mulberry", value: "#642C43" },
      { id: "lotus", name: "Dusty Lotus", value: "#C8959F" },
    ],
    sizes: standardSizes,
    occasions: ["Festive", "Wedding Guest"],
    tags: ["festive-atelier"],
    fabric: "Mulberry silk blend with antique-gold gota",
    fit: "Panelled Anarkali with a defined waist and full sweep",
    care: "Dry clean only. Steam lightly from the reverse.",
    description:
      "A luminous panelled Anarkali cut for movement, finished with restrained antique-gold gota and tonal handwork.",
  },
  {
    id: "lum-003",
    slug: "meher-ivory-angrakha",
    name: "Meher Ivory Angrakha",
    category: "suit-sets",
    categoryLabel: "Suit Sets",
    price: 7490,
    badge: "New",
    image: "/images/products/03-meher-angrakha.webp",
    alternateImage: "/images/products/alt-03-meher-angrakha.webp",
    colors: [
      { id: "ivory", name: "Luminous Ivory", value: "#F7F2E9" },
      { id: "wine", name: "Wine", value: "#6B2F45" },
    ],
    sizes: standardSizes,
    occasions: ["Everyday", "Festive"],
    tags: ["new-arrivals", "teen-edit"],
    fabric: "Textured cotton-silk with wine piping",
    fit: "Wrap-inspired Angrakha with an adjustable inner tie",
    care: "Gentle dry clean. Avoid direct heat on piping.",
    description:
      "An ivory Angrakha shaped by wine piping and tiny hand knots, designed to move from intimate celebrations to evening dinners.",
  },
  {
    id: "lum-004",
    slug: "gul-dusty-rose-sharara",
    name: "Gul Dusty Rose Sharara",
    category: "suit-sets",
    categoryLabel: "Suit Sets",
    price: 9990,
    image: "/images/products/04-gul-sharara.webp",
    colors: [
      { id: "rose", name: "Dawn Rose", value: "#D0A0A8" },
      { id: "champagne", name: "Champagne", value: "#B9975B" },
    ],
    sizes: standardSizes,
    occasions: ["Party", "Festive"],
    tags: ["teen-edit", "festive-atelier"],
    fabric: "Silk georgette with champagne threadwork",
    fit: "Short kurta with high-rise flared sharara",
    care: "Dry clean only. Fold along garment seams.",
    description:
      "A soft rose sharara set illuminated by fine champagne threadwork and a sheer tonal dupatta.",
  },
  {
    id: "lum-005",
    slug: "aarzoo-teal-palazzo-set",
    name: "Aarzoo Teal Palazzo Set",
    category: "suit-sets",
    categoryLabel: "Suit Sets",
    price: 6490,
    image: "/images/products/05-aarzoo-palazzo.webp",
    colors: [
      { id: "teal", name: "Deep Teal", value: "#214B4B" },
      { id: "gold", name: "Burnished Gold", value: "#B9975B" },
    ],
    sizes: standardSizes,
    occasions: ["Everyday", "Party"],
    tags: ["new-arrivals"],
    fabric: "Modal satin with woven-gold edging",
    fit: "Relaxed kurta and fluid wide-leg palazzo",
    care: "Dry clean recommended. Cool iron inside out.",
    description:
      "Deep teal modal satin falls into an easy palazzo silhouette, sharpened by a precise woven-gold edge.",
  },
  {
    id: "lum-006",
    slug: "saanjh-saffron-churidar",
    name: "Saanjh Saffron Churidar",
    category: "suit-sets",
    categoryLabel: "Suit Sets",
    price: 5990,
    image: "/images/products/06-saanjh-churidar.webp",
    colors: [
      { id: "saffron", name: "Saffron", value: "#C97732" },
      { id: "ivory", name: "Luminous Ivory", value: "#F7F2E9" },
    ],
    sizes: standardSizes,
    occasions: ["Everyday", "Festive"],
    tags: ["teen-edit"],
    fabric: "Cotton-silk with fine mukaish dots",
    fit: "Long-line kurta with a close churidar",
    care: "Dry clean for first wash, then gentle hand wash.",
    description:
      "Sunset saffron meets fine mukaish dots in an elongated silhouette grounded by an ivory churidar.",
  },
  {
    id: "lum-007",
    slug: "reya-ruby-silk-kurta-set",
    name: "Reya Ruby Silk Kurta Set",
    category: "kurta-sets",
    categoryLabel: "Kurta Sets",
    price: 5490,
    badge: "New",
    image: "/images/products/07-reya-silk-kurta.webp",
    colors: [
      { id: "ruby", name: "Ruby", value: "#7E2638" },
      { id: "plum", name: "Midnight Plum", value: "#21171D" },
    ],
    sizes: standardSizes,
    occasions: ["Party", "Festive"],
    tags: ["new-arrivals"],
    fabric: "Ruby silk-cotton with tonal embroidery",
    fit: "Relaxed straight kurta with tapered trousers",
    care: "Dry clean only.",
    description:
      "A polished ruby kurta with tonal embroidery that reveals itself as the light shifts.",
  },
  {
    id: "lum-008",
    slug: "tara-pearl-chanderi-kurta",
    name: "Tara Pearl Chanderi Kurta",
    category: "kurta-sets",
    categoryLabel: "Kurta Sets",
    price: 4490,
    image: "/images/products/08-tara-chanderi-kurta.webp",
    colors: [
      { id: "pearl", name: "Pearl Grey", value: "#CAC6C2" },
      { id: "champagne", name: "Champagne", value: "#B9975B" },
    ],
    sizes: standardSizes,
    occasions: ["Everyday", "Festive"],
    tags: ["teen-edit"],
    fabric: "Pearl chanderi with champagne stitch lines",
    fit: "Easy A-line kurta with side slits",
    care: "Dry clean or gentle cold hand wash.",
    description:
      "A feather-light pearl chanderi kurta, drawn with linear champagne stitches and quiet translucence.",
  },
  {
    id: "lum-009",
    slug: "naira-indigo-cotton-kurta",
    name: "Naira Indigo Cotton Kurta",
    category: "kurta-sets",
    categoryLabel: "Kurta Sets",
    price: 2490,
    image: "/images/products/09-naira-cotton-kurta.webp",
    colors: [
      { id: "indigo", name: "Indigo", value: "#25385A" },
      { id: "ivory", name: "Luminous Ivory", value: "#F7F2E9" },
    ],
    sizes: standardSizes,
    occasions: ["Everyday"],
    tags: ["teen-edit"],
    fabric: "Breathable cotton with hand-block-inspired print",
    fit: "Relaxed everyday fit with curved hem",
    care: "Cold hand wash separately. Dry in shade.",
    description:
      "An everyday indigo kurta that translates hand-block rhythm into a crisp, modern repeat.",
  },
  {
    id: "lum-010",
    slug: "eira-wine-velvet-kurta",
    name: "Eira Wine Velvet Kurta",
    category: "kurta-sets",
    categoryLabel: "Kurta Sets",
    price: 6990,
    badge: "Limited",
    image: "/images/products/10-eira-velvet-kurta.webp",
    colors: [
      { id: "wine", name: "Wine", value: "#6B2F45" },
      { id: "plum", name: "Midnight Plum", value: "#21171D" },
    ],
    sizes: standardSizes,
    occasions: ["Party", "Wedding Guest"],
    tags: ["festive-atelier"],
    fabric: "Soft-pile velvet with hand-beaded neckline",
    fit: "Column kurta with side vents and tapered trousers",
    care: "Specialist dry clean only.",
    description:
      "Wine velvet catches the evening light in a clean column silhouette with a hand-beaded neckline.",
  },
  {
    id: "lum-011",
    slug: "aabha-antique-gold-lehenga",
    name: "Aabha Antique Gold Lehenga",
    category: "lehengas",
    categoryLabel: "Lehengas",
    price: 19990,
    badge: "Bestseller",
    image: "/images/products/11-aabha-lehenga.webp",
    alternateImage: "/images/products/alt-11-aabha-lehenga.webp",
    colors: [
      { id: "gold", name: "Antique Gold", value: "#B9975B" },
      { id: "mulberry", name: "Mulberry", value: "#642C43" },
    ],
    sizes: standardSizes,
    occasions: ["Wedding Guest", "Festive"],
    tags: ["festive-atelier"],
    fabric: "Textured tissue with mulberry resham and zari",
    fit: "High-waist lehenga with a structured cropped blouse",
    care: "Specialist dry clean. Hang blouse, fold skirt.",
    description:
      "Antique-gold tissue is grounded by mulberry resham in a modern lehenga made for luminous entrances.",
  },
  {
    id: "lum-012",
    slug: "iyla-dusty-lotus-lehenga",
    name: "Iyla Dusty Lotus Lehenga",
    category: "lehengas",
    categoryLabel: "Lehengas",
    price: 16990,
    image: "/images/products/12-iyla-organza-lehenga.webp",
    alternateImage: "/images/products/alt-12-iyla-organza-lehenga.webp",
    colors: [
      { id: "lotus", name: "Dusty Lotus", value: "#C8959F" },
      { id: "ivory", name: "Luminous Ivory", value: "#F7F2E9" },
    ],
    sizes: standardSizes,
    occasions: ["Wedding Guest", "Party"],
    tags: ["teen-edit", "festive-atelier"],
    fabric: "Layered organza with scattered thread blooms",
    fit: "Lightweight circular skirt with adjustable blouse",
    care: "Dry clean only. Do not compress organza.",
    description:
      "Airy organza in dusty lotus, scattered with thread blooms that appear to float above the surface.",
  },
  {
    id: "lum-013",
    slug: "roshni-midnight-brocade-lehenga",
    name: "Roshni Midnight Brocade Lehenga",
    category: "lehengas",
    categoryLabel: "Lehengas",
    price: 24900,
    badge: "Limited",
    image: "/images/products/13-roshni-brocade-lehenga.webp",
    colors: [
      { id: "plum", name: "Midnight Plum", value: "#21171D" },
      { id: "gold", name: "Burnished Zari", value: "#B48A4A" },
    ],
    sizes: standardSizes,
    occasions: ["Wedding Guest"],
    tags: ["festive-atelier"],
    fabric: "Custom-woven brocade with burnished zari",
    fit: "Architectural skirt with a long-line blouse",
    care: "Specialist dry clean and archival storage.",
    description:
      "Our statement brocade: midnight plum woven with burnished zari in a graphic light-ray motif.",
  },
  {
    id: "lum-014",
    slug: "mira-ivory-drape-dress",
    name: "Mira Ivory Drape Dress",
    category: "fusion",
    categoryLabel: "Fusion",
    price: 7990,
    badge: "New",
    image: "/images/products/14-mira-drape-dress.webp",
    colors: [
      { id: "ivory", name: "Luminous Ivory", value: "#F7F2E9" },
      { id: "champagne", name: "Champagne", value: "#B9975B" },
    ],
    sizes: standardSizes,
    occasions: ["Party", "Wedding Guest"],
    tags: ["new-arrivals", "teen-edit"],
    fabric: "Fluid crepe with hand-finished drape",
    fit: "Asymmetric draped midi with an inner slip",
    care: "Dry clean only. Steam on low.",
    description:
      "A luminous ivory drape dress balancing sari-inspired movement with a precise modern line.",
  },
  {
    id: "lum-015",
    slug: "leher-mulberry-coord",
    name: "Leher Mulberry Co-ord",
    category: "fusion",
    categoryLabel: "Fusion",
    price: 6490,
    image: "/images/products/15-leher-coord.webp",
    colors: [
      { id: "mulberry", name: "Mulberry", value: "#642C43" },
      { id: "rose", name: "Dawn Rose", value: "#D0A0A8" },
    ],
    sizes: standardSizes,
    occasions: ["Party", "Everyday"],
    tags: ["teen-edit"],
    fabric: "Textured satin with tonal topstitching",
    fit: "Cropped tunic and wide-leg trousers",
    care: "Gentle dry clean or cold hand wash.",
    description:
      "A mulberry co-ord with a cropped tunic and flowing trousers, made for effortless evening movement.",
  },
  {
    id: "lum-016",
    slug: "aina-ink-jacket-set",
    name: "Aina Ink Jacket Set",
    category: "fusion",
    categoryLabel: "Fusion",
    price: 10990,
    image: "/images/products/16-aina-jacket-set.webp",
    alternateImage: "/images/products/alt-16-aina-jacket-set.webp",
    colors: [
      { id: "ink", name: "Ink Plum", value: "#21171D" },
      { id: "ivory", name: "Luminous Ivory", value: "#F7F2E9" },
    ],
    sizes: standardSizes,
    occasions: ["Party", "Wedding Guest"],
    tags: ["new-arrivals"],
    fabric: "Silk-wool jacket over fluid crepe separates",
    fit: "Long-line jacket with a relaxed inner set",
    care: "Dry clean only.",
    description:
      "A long ink-plum jacket cuts through fluid ivory separates with a single line of champagne handwork.",
  },
  {
    id: "lum-017",
    slug: "sitara-champagne-tissue-saree",
    name: "Sitara Champagne Tissue Saree",
    category: "sarees",
    categoryLabel: "Contemporary Sarees",
    price: 11990,
    badge: "Bestseller",
    image: "/images/products/17-sitara-saree.webp",
    colors: [
      { id: "champagne", name: "Champagne", value: "#B9975B" },
      { id: "ivory", name: "Luminous Ivory", value: "#F7F2E9" },
    ],
    sizes: ["One Size"],
    occasions: ["Festive", "Wedding Guest"],
    tags: ["festive-atelier"],
    fabric: "Lightweight tissue with hand-rolled edge",
    fit: "5.5 metre saree with unstitched blouse fabric",
    care: "Dry clean only. Store rolled.",
    description:
      "Champagne tissue holds light without heaviness, finished by hand with an almost invisible edge.",
  },
  {
    id: "lum-018",
    slug: "vela-wine-ombre-drape",
    name: "Vela Wine Ombré Drape",
    category: "sarees",
    categoryLabel: "Contemporary Sarees",
    price: 9490,
    badge: "New",
    image: "/images/products/18-vela-contemporary-drape.webp",
    colors: [
      { id: "wine", name: "Wine Ombré", value: "#6B2F45" },
      { id: "ivory", name: "Luminous Ivory", value: "#F7F2E9" },
    ],
    sizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL"],
    occasions: ["Party", "Festive"],
    tags: ["new-arrivals", "teen-edit"],
    fabric: "Pre-draped georgette with a sculpted blouse",
    fit: "Ready-to-wear drape with adjustable waist",
    care: "Dry clean only.",
    description:
      "A ready-to-wear georgette drape that moves from wine to ivory like evening light crossing a room.",
  },
];

export const collections = [
  {
    slug: "suit-sets",
    name: "Suit Sets",
    eyebrow: "The new foundation",
    description: "Clean lines, considered handwork, and silhouettes made to move.",
    image: "/images/editorial/suit-sets.webp",
  },
  {
    slug: "kurta-sets",
    name: "Kurta Sets",
    eyebrow: "Everyday illumination",
    description: "Quiet detail for mornings that carry into evening.",
    image: "/images/editorial/kurta-sets.webp",
  },
  {
    slug: "lehengas",
    name: "Lehengas",
    eyebrow: "Occasion, reimagined",
    description: "Light-catching volume with a modern sense of proportion.",
    image: "/images/editorial/lehengas.webp",
  },
  {
    slug: "fusion",
    name: "Fusion",
    eyebrow: "Tradition in motion",
    description: "Drapes, jackets, and co-ords that redraw familiar forms.",
    image: "/images/editorial/fusion.webp",
  },
  {
    slug: "sarees",
    name: "Contemporary Sarees",
    eyebrow: "Fluid light",
    description: "Tissue, georgette, and modern drapes with effortless presence.",
    image: "/images/editorial/sarees.webp",
  },
  {
    slug: "teen-edit",
    name: "Teen Edit",
    eyebrow: "A lighter point of view",
    description: "Fresh proportions and easy celebration dressing for ages 15+.",
    image: "/images/editorial/teen-edit.webp",
  },
];

export function formatINR(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function getProduct(slug: string) {
  return products.find((product) => product.slug === slug);
}

export function getCollection(slug: string) {
  return collections.find((collection) => collection.slug === slug);
}

export function productsForCollection(slug: string) {
  if (slug === "teen-edit") {
    return products.filter((product) => product.tags.includes("teen-edit"));
  }
  return products.filter((product) => product.category === slug);
}
