
const DEFAULT_MAX_PAGES = 100;
const HARD_MAX_PAGES = 1000;

type PaginationMetadata = {
  total_count: number;
  per_page: number;
  page: number;
  count_pages: number;
  begin: number;
  end: number;
};

type AvailabilityPage = {
  vehicles: unknown[];
  pagination: PaginationMetadata;
};

type PaginationOptions = {
  maxPages?: number;
};

type PageFetcher = (
  page: number
) => Promise<unknown>;

// ========================================
// VALIDATION
// ========================================

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isNonNegativeInteger(
  value: unknown
): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0
  );
}

function isPositiveInteger(
  value: unknown
): value is number {
  return (
    isNonNegativeInteger(value) &&
    value > 0
  );
}

function parsePagination(
  value: unknown
): PaginationMetadata {
  if (!isRecord(value)) {
    throw new Error(
      "Invalid RentSyst pagination metadata"
    );
  }

  const {
    total_count,
    per_page,
    page,
    count_pages,
    begin,
    end,
  } = value;

  if (
    !isNonNegativeInteger(total_count) ||
    !isPositiveInteger(per_page) ||
    !isPositiveInteger(page) ||
    !isNonNegativeInteger(count_pages) ||
    !isNonNegativeInteger(begin) ||
    !isNonNegativeInteger(end)
  ) {
    throw new Error(
      "Invalid RentSyst pagination values"
    );
  }

  if (total_count === 0) {
    if (
      count_pages > 1 ||
      page !== 1 ||
      begin !== 0 ||
      end !== 0
    ) {
      throw new Error(
        "Invalid empty RentSyst pagination"
      );
    }
  } else {
    if (
      count_pages !==
        Math.ceil(total_count / per_page) ||
      page > count_pages ||
      begin !== (page - 1) * per_page + 1 ||
      end !== Math.min(
        page * per_page,
        total_count
      )
    ) {
      throw new Error(
        "Inconsistent RentSyst pagination"
      );
    }
  }

  return {
    total_count,
    per_page,
    page,
    count_pages,
    begin,
    end,
  };
}

function parseAvailabilityPage(
  value: unknown
): AvailabilityPage {
  if (
    !isRecord(value) ||
    !Array.isArray(value.vehicles)
  ) {
    throw new Error(
      "Invalid RentSyst availability page"
    );
  }

  const pagination = parsePagination(
    value.pagination
  );

  const expectedCount =
    pagination.total_count === 0
      ? 0
      : pagination.end -
        pagination.begin +
        1;

  if (
    value.vehicles.length !== expectedCount
  ) {
    throw new Error(
      "RentSyst page vehicle count mismatch"
    );
  }

  return {
    vehicles: value.vehicles,
    pagination,
  };
}

function getVehicleId(
  vehicle: unknown
): string {
  if (
    !isRecord(vehicle) ||
    typeof vehicle.id !== "string" ||
    vehicle.id.trim().length === 0
  ) {
    throw new Error(
      "Invalid RentSyst vehicle ID"
    );
  }

  return vehicle.id.trim();
}

// ========================================
// PAGINATION
// ========================================

export async function fetchAllRentSystPages(
  fetchPage: PageFetcher,
  options: PaginationOptions = {}
): Promise<unknown[]> {
  const maxPages =
    options.maxPages ?? DEFAULT_MAX_PAGES;

  if (
    !isPositiveInteger(maxPages) ||
    maxPages > HARD_MAX_PAGES
  ) {
    throw new Error(
      "Invalid pagination page limit"
    );
  }

  const firstPage =
    parseAvailabilityPage(
      await fetchPage(1)
    );

  const initial =
    firstPage.pagination;

  if (initial.page !== 1) {
    throw new Error(
      "Unexpected RentSyst page number"
    );
  }

  if (
    initial.count_pages > maxPages
  ) {
    throw new Error(
      "RentSyst pagination limit exceeded"
    );
  }

  const vehicles: unknown[] = [];
  const seenIds = new Set<string>();

  function appendVehicles(
    pageVehicles: unknown[]
  ): void {
    for (const vehicle of pageVehicles) {
      const id = getVehicleId(vehicle);

      if (seenIds.has(id)) {
        throw new Error(
          "Duplicate RentSyst vehicle ID"
        );
      }

      seenIds.add(id);
      vehicles.push(vehicle);
    }
  }

  appendVehicles(firstPage.vehicles);

  for (
    let page = 2;
    page <= initial.count_pages;
    page++
  ) {
    const current =
      parseAvailabilityPage(
        await fetchPage(page)
      );

    const metadata =
      current.pagination;

    if (metadata.page !== page) {
      throw new Error(
        "Unexpected RentSyst page number"
      );
    }

    if (
      metadata.total_count !==
        initial.total_count ||
      metadata.per_page !==
        initial.per_page ||
      metadata.count_pages !==
        initial.count_pages
    ) {
      throw new Error(
        "RentSyst pagination changed during retrieval"
      );
    }

    appendVehicles(current.vehicles);
  }

  if (
    vehicles.length !== initial.total_count
  ) {
    throw new Error(
      "RentSyst total vehicle count mismatch"
    );
  }

  return vehicles;
}
