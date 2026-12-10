import type { CarCategoryKey } from "../src/types/Car";

import type {
  AvailabilitySearch,
} from "../src/booking/models/AvailabilitySearch";

import type {
  VehicleOffer,
} from "../src/booking/models/VehicleOffer";

import {
  fetchAllRentSystPages,
} from "./rentsystPagination";

import {
  mapRentSystAvailability,
} from "./rentsystMapper";

// ========================================
// CONFIGURATION
// ========================================

const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 100;

const DEFAULT_MAX_PAGES = 20;
const HARD_MAX_PAGES = 100;

// ========================================
// TYPES
// ========================================

export type RentSystAvailabilityPageRequest = {
  pickupLocationId: string;
  dropoffLocationId: string;
  pickupDateTime: string;
  dropoffDateTime: string;
  page: number;
  perPage: number;
};

export type RentSystAvailabilityPageFetcher = (
  request: RentSystAvailabilityPageRequest
) => Promise<unknown>;

type AvailabilityServiceOptions = {
  pageSize?: number;
  maxPages?: number;
};

// ========================================
// VALIDATION
// ========================================

function isValidCategory(
  value: unknown
): value is CarCategoryKey {
  return (
    value === "economy" ||
    value === "compact" ||
    value === "suv"
  );
}

function isValidLocationId(
  value: unknown
): value is string {
  return (
    typeof value === "string" &&
    value.trim().length > 0
  );
}

function isValidDateTime(
  value: unknown
): value is string {
  if (typeof value !== "string") {
    return false;
  }

  const match =
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/
      .exec(value);

  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6] ?? "0");

  if (
    year < 1000 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour > 23 ||
    minute > 59 ||
    second > 59
  ) {
    return false;
  }

  const date = new Date(
    Date.UTC(
      year,
      month - 1,
      day,
      hour,
      minute,
      second
    )
  );

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day &&
    date.getUTCHours() === hour &&
    date.getUTCMinutes() === minute &&
    date.getUTCSeconds() === second
  );
}

function normalizeDateTime(
  value: string
): string {
  const normalized = value.replace(" ", "T");

  return normalized.length === 16
    ? `${normalized}:00`
    : normalized;
}

export function validateSearch(
  search: AvailabilitySearch
): void {
  if (
    !isValidLocationId(
      search.pickupLocationId
    ) ||
    !isValidLocationId(
      search.dropoffLocationId
    )
  ) {
    throw new Error(
      "Invalid rental location"
    );
  }

  if (
    !isValidDateTime(
      search.pickupDateTime
    ) ||
    !isValidDateTime(
      search.dropoffDateTime
    )
  ) {
    throw new Error(
      "Invalid rental date or time"
    );
  }

  const pickup = normalizeDateTime(
    search.pickupDateTime
  );

  const dropoff = normalizeDateTime(
    search.dropoffDateTime
  );

  if (dropoff <= pickup) {
    throw new Error(
      "Dropoff must be after pickup"
    );
  }

  if (
    search.categoryKey !== undefined &&
    !isValidCategory(search.categoryKey)
  ) {
    throw new Error(
      "Invalid rental vehicle category"
    );
  }

  if (
    search.driverAge !== undefined &&
    (
      !Number.isSafeInteger(
        search.driverAge
      ) ||
      search.driverAge < 21 ||
      search.driverAge > 79
    )
  ) {
    throw new Error(
      "Invalid driver age"
    );
  }
}

// ========================================
// AVAILABILITY SERVICE
// ========================================

export class RentSystAvailabilityService {
  private readonly fetchPage:
    RentSystAvailabilityPageFetcher;

  private readonly pageSize: number;

  private readonly maxPages: number;

  constructor(
    fetchPage: RentSystAvailabilityPageFetcher,
    options: AvailabilityServiceOptions = {}
  ) {
    const pageSize =
      options.pageSize ?? DEFAULT_PAGE_SIZE;

    const maxPages =
      options.maxPages ?? DEFAULT_MAX_PAGES;

    if (
      !Number.isSafeInteger(pageSize) ||
      pageSize <= 0 ||
      pageSize > MAX_PAGE_SIZE
    ) {
      throw new Error(
        "Invalid availability page size"
      );
    }

    if (
      !Number.isSafeInteger(maxPages) ||
      maxPages <= 0 ||
      maxPages > HARD_MAX_PAGES
    ) {
      throw new Error(
        "Invalid availability page limit"
      );
    }

    this.fetchPage = fetchPage;
    this.pageSize = pageSize;
    this.maxPages = maxPages;
  }

  async searchAvailability(
    search: AvailabilitySearch
  ): Promise<VehicleOffer[]> {
    validateSearch(search);

    const pickupLocationId =
      search.pickupLocationId.trim();

    const dropoffLocationId =
      search.dropoffLocationId.trim();

    const pickupDateTime =
      normalizeDateTime(
        search.pickupDateTime
      );

    const dropoffDateTime =
      normalizeDateTime(
        search.dropoffDateTime
      );

    const categoryKey = search.categoryKey;

    const vehicles =
      await fetchAllRentSystPages(
        (page) =>
          this.fetchPage({
            pickupLocationId,
            dropoffLocationId,
            pickupDateTime,
            dropoffDateTime,
            page,
            perPage: this.pageSize,
          }),
        {
          maxPages: this.maxPages,
        }
      );

    return mapRentSystAvailability(
      { vehicles },
      categoryKey
    );
  }
}
