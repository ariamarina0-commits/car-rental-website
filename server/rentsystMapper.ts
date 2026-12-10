import type { RentalVehicle } from "../src/booking/models/RentalVehicle";
import type { VehicleOffer } from "../src/booking/models/VehicleOffer";
import type { CarCategoryKey } from "../src/types/Car";

import {
  mapRentSystGroup,
  getCategoryLabel,
} from "./rentsystCategories";

// ========================================
// VALIDATION HELPERS
// ========================================

function parseText(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const text = value.trim();

  return text.length > 0 ? text : null;
}

function parsePrice(value: unknown): number | null {
  if (
    typeof value !== "string" ||
    !/^\d+(\.\d{1,2})?$/.test(value.trim())
  ) {
    return null;
  }

  const price = Number(value);

  return Number.isFinite(price) && price >= 0
    ? price
    : null;
}

function parseInteger(
  value: unknown,
  minimum = 0
): number | null {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < minimum
  ) {
    return null;
  }

  return value;
}

// ========================================
// TRANSMISSION
// ========================================

function mapTransmission(
  value: unknown
): RentalVehicle["transmission"] | null {
  const transmission = parseText(value)?.toLowerCase();

  switch (transmission) {
    case "automatic":
    case "automatic transmission":
    case "automatic transmission (at)":
    case "at":
      return "automatic";

    case "manual":
    case "manual transmission":
    case "manual transmission (mt)":
    case "mt":
      return "manual";

    default:
      return null;
  }
}

// ========================================
// CURRENCY
// ========================================

function mapCurrency(value: unknown): "EUR" | null {
  const currency = parseText(value)?.toUpperCase();

  if (currency === "EUR" || currency === "€") {
    return "EUR";
  }

  return null;
}

// ========================================
// IMAGE
// ========================================

function mapImage(value: unknown): string | undefined {
  const image = parseText(value);

  if (!image) {
    return undefined;
  }

  try {
    const url = new URL(image);

    return url.protocol === "https:"
      ? url.toString()
      : undefined;
  } catch {
    return undefined;
  }
}

// ========================================
// VEHICLE OFFER MAPPER
// ========================================

export function mapRentSystVehicle(
  raw: unknown
): VehicleOffer | null {
  if (
    typeof raw !== "object" ||
    raw === null ||
    Array.isArray(raw)
  ) {
    return null;
  }

  const data = raw as Record<string, unknown>;

  const id = parseText(data.id);
  const brand = parseText(data.brand);
  const model = parseText(data.mark);

  const categoryKey = mapRentSystGroup(data.group);

  const transmission = mapTransmission(
    data.transmission
  );

  const seats = parseInteger(data.number_seats, 1);
  const doors = parseInteger(data.number_doors, 1);

  const luggage = parseInteger(data.large_bags);

  const rentalDays = parseInteger(data.count_days, 1);

  const basePrice = parsePrice(data.price);
  const totalPrice = parsePrice(data.total_price);

  const currency = mapCurrency(data.currency);

  if (
    !id ||
    !brand ||
    !model ||
    !categoryKey ||
    !transmission ||
    seats === null ||
    rentalDays === null ||
    basePrice === null ||
    totalPrice === null ||
    !currency
  ) {
    return null;
  }

  const vehicle: RentalVehicle = {
    id,
    name: `${brand} ${model}`,
    category: getCategoryLabel(categoryKey),
    categoryKey,
    transmission,
    fuelType: parseText(data.fuel) ?? undefined,
    seats,
    doors: doors ?? undefined,
    luggage: luggage ?? undefined,
    image: mapImage(data.thumbnail),
  };

  return {
    vehicle,
    available: true,
    pricing: {
      rentalDays,
      basePrice,
      totalPrice,
      currency,
    },
  };
}

// ========================================
// AVAILABILITY MAPPER
// ========================================

export function mapRentSystAvailability(
  raw: unknown,
  categoryKey?: CarCategoryKey
): VehicleOffer[] {
  if (
    typeof raw !== "object" ||
    raw === null ||
    !("vehicles" in raw) ||
    !Array.isArray(raw.vehicles)
  ) {
    throw new Error(
      "Invalid RentSyst availability response"
    );
  }

  const offers: VehicleOffer[] = [];

  for (const rawVehicle of raw.vehicles) {
    const offer = mapRentSystVehicle(rawVehicle);

    if (!offer) {
      throw new Error(
        "Unable to map RentSyst vehicle"
      );
    }

    if (
      categoryKey !== undefined &&
      offer.vehicle.categoryKey !== categoryKey
    ) {
      continue;
    }

    offers.push(offer);
  }

  return offers;
}