import type { Product } from "@/lib/catalog-model";

type ProductExperience = {
  sampleSize: string;
  fitGuidance: string;
  fabricBehaviour: string;
  stylingNote: string;
};

const categoryNotes: Record<string, Pick<ProductExperience, "fitGuidance" | "stylingNote">> = {
  "suit-sets": {
    fitGuidance: "Choose from the bust first; the trouser is cut with comfortable ease.",
    stylingNote: "Keep the dupatta long and clean, or pin one shoulder for a sharper line.",
  },
  "kurta-sets": {
    fitGuidance: "Follow your usual size for the intended easy, straight silhouette.",
    stylingNote: "Pair with a low heel and minimal jewellery to keep the line modern.",
  },
  lehengas: {
    fitGuidance: "Choose from the waist and bust; the skirt is designed with movement in mind.",
    stylingNote: "Let one statement element lead: the drape, the blouse, or the jewellery.",
  },
  fusion: {
    fitGuidance: "Follow the closest body measurement for the sculpted upper silhouette.",
    stylingNote: "Wear the complete set, then remove one layer for a quieter second look.",
  },
  sarees: {
    fitGuidance: "Select the blouse size from the bust; the drape is designed for adjustable ease.",
    stylingNote: "Keep the pleats narrow and the pallu directional for the intended architecture.",
  },
  dresses: {
    fitGuidance: "Choose from the bust and hip; size up when between measurements.",
    stylingNote: "The silhouette is the statement—keep accessories precise and spare.",
  },
  denim: {
    fitGuidance: "Choose from the hip; the denim is intended to settle with wear.",
    stylingNote: "Balance the strong line with a close top or a fluid layer.",
  },
  tailoring: {
    fitGuidance: "Choose from the shoulder and bust for the intended clean structure.",
    stylingNote: "Wear as a full look or break the tailoring with denim after dark.",
  },
  tops: {
    fitGuidance: "Follow the bust measurement; size up for a deliberately relaxed line.",
    stylingNote: "Tuck only the front edge to preserve movement through the back.",
  },
};

function fabricBehaviour(fabric: string) {
  const value = fabric.toLocaleLowerCase("en");
  if (/satin|silk|organza|chiffon|georgette/u.test(value)) {
    return "Fluid with a soft sheen; move gently around jewellery and textured surfaces.";
  }
  if (/denim|twill|brocade|jacquard/u.test(value)) {
    return "Structured with a defined line; it softens slightly through considered wear.";
  }
  if (/cotton|linen/u.test(value)) {
    return "Breathable with a natural hand; subtle creasing is part of the character.";
  }
  return "Designed to hold its silhouette while remaining comfortable in movement.";
}

export function getProductExperience(product: Product): ProductExperience {
  const notes = categoryNotes[product.category] ?? {
    fitGuidance: "Follow the closest body measurement and size up when between sizes.",
    stylingNote: "Let the silhouette lead and keep the finishing details considered.",
  };

  return {
    sampleSize: "S",
    fitGuidance: notes.fitGuidance,
    fabricBehaviour: fabricBehaviour(product.fabric),
    stylingNote: notes.stylingNote,
  };
}
