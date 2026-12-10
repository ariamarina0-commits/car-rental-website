
import type {
  CarCategory,
  CarCategoryKey,
} from "../src/types/Car";

// Provisional mapping.
// Update these values when the actual RentSyst
// groups are confirmed.

const rentSystCategoryGroups: Record<
  CarCategoryKey,
  readonly string[]
> = {
  economy: ["Economy"],
  compact: ["Compact"],
  suv: ["SUV"],
};

const categoryLabels: Record<
  CarCategoryKey,
  CarCategory
> = {
  economy: "Economy",
  compact: "Compact",
  suv: "SUV",
};

function normalizeGroupName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function mapRentSystGroup(
  group: unknown
): CarCategoryKey | null {
  if (typeof group !== "string") {
    return null;
  }

  const normalizedGroup = normalizeGroupName(group);

  const categoryKeys = Object.keys(
    rentSystCategoryGroups
  ) as CarCategoryKey[];

  for (const categoryKey of categoryKeys) {
    const groups = rentSystCategoryGroups[categoryKey];

    const matches = groups.some(
      (name) =>
        normalizeGroupName(name) === normalizedGroup
    );

    if (matches) {
      return categoryKey;
    }
  }

  return null;
}

export function getCategoryLabel(
  categoryKey: CarCategoryKey
): CarCategory {
  return categoryLabels[categoryKey];
}

export function matchesRentSystCategory(
  group: unknown,
  categoryKey: CarCategoryKey
): boolean {
  return mapRentSystGroup(group) === categoryKey;
}
