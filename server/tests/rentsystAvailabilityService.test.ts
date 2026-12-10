
import { describe, it, expect, vi } from "vitest";

import {
  RentSystAvailabilityService,
} from "../rentsystAvailabilityService";

import type {
  RentSystAvailabilityPageFetcher,
} from "../rentsystAvailabilityService";

import type {
  AvailabilitySearch,
} from "../../src/booking/models/AvailabilitySearch";

// ========================================
// TEST HELPERS
// ========================================

function createSearch(
  overrides: Partial<AvailabilitySearch> = {}
): AvailabilitySearch {
  return {
    pickupLocationId: "101",
    dropoffLocationId: "102",
    pickupDateTime: "2027-06-15T10:00",
    dropoffDateTime: "2027-06-18T10:00",
    driverAge: 28,
    ...overrides,
  };
}

function createVehicle(
  id: string,
  group = "Economy",
  overrides: Record<string, unknown> = {}
) {
  return {
    id,
    brand: "Toyota",
    mark: "Aygo",
    group,
    number_seats: 4,
    number_doors: 5,
    large_bags: 2,
    small_bags: 1,
    fuel: "Petrol",
    transmission: "Manual Transmission (MT)",
    thumbnail: "https://example.com/car.png",
    price: "35.00",
    total_price: "95.00",
    currency: "EUR",
    count_days: 3,
    ...overrides,
  };
}

function createPage(
  page: number,
  totalCount: number,
  perPage: number,
  vehicles: unknown[]
) {
  return {
    vehicles,
    pagination: {
      total_count: totalCount,
      per_page: perPage,
      page,
      count_pages: Math.ceil(
        totalCount / perPage
      ),
      begin:
        totalCount === 0
          ? 0
          : (page - 1) * perPage + 1,
      end: Math.min(
        page * perPage,
        totalCount
      ),
    },
  };
}

function createFetcher() {
  return vi.fn<
    RentSystAvailabilityPageFetcher
  >();
}

// ========================================
// SUCCESSFUL SEARCH
// ========================================

describe("RentSyst availability service", () => {
  it("returns normalized vehicle offers", async () => {
    const fetchPage = createFetcher();

    fetchPage.mockResolvedValue(
      createPage(1, 1, 50, [
        createVehicle("1001"),
      ])
    );

    const service =
      new RentSystAvailabilityService(
        fetchPage
      );

    const result =
      await service.searchAvailability(
        createSearch()
      );

    expect(result).toHaveLength(1);

    expect(result[0]).toMatchObject({
      vehicle: {
        id: "1001",
        categoryKey: "economy",
        transmission: "manual",
        seats: 4,
      },
      available: true,
      pricing: {
        rentalDays: 3,
        basePrice: 35,
        totalPrice: 95,
        currency: "EUR",
      },
    });
  });

  it("sends normalized search parameters", async () => {
    const fetchPage = createFetcher();

    fetchPage.mockResolvedValue(
      createPage(1, 0, 50, [])
    );

    const service =
      new RentSystAvailabilityService(
        fetchPage
      );

    await service.searchAvailability(
      createSearch()
    );

    expect(fetchPage).toHaveBeenCalledWith({
      pickupLocationId: "101",
      dropoffLocationId: "102",
      pickupDateTime: "2027-06-15T10:00:00",
      dropoffDateTime: "2027-06-18T10:00:00",
      page: 1,
      perPage: 50,
    });
  });

  it("trims location IDs", async () => {
    const fetchPage = createFetcher();

    fetchPage.mockResolvedValue(
      createPage(1, 0, 50, [])
    );

    const service =
      new RentSystAvailabilityService(
        fetchPage
      );

    await service.searchAvailability(
      createSearch({
        pickupLocationId: " 101 ",
        dropoffLocationId: " 102 ",
      })
    );

    expect(fetchPage).toHaveBeenCalledWith(
      expect.objectContaining({
        pickupLocationId: "101",
        dropoffLocationId: "102",
      })
    );
  });

  it("normalizes space-separated dates", async () => {
    const fetchPage = createFetcher();

    fetchPage.mockResolvedValue(
      createPage(1, 0, 50, [])
    );

    const service =
      new RentSystAvailabilityService(
        fetchPage
      );

    await service.searchAvailability(
      createSearch({
        pickupDateTime: "2027-06-15 10:00",
        dropoffDateTime: "2027-06-18 10:00",
      })
    );

    expect(fetchPage).toHaveBeenCalledWith(
      expect.objectContaining({
        pickupDateTime:
          "2027-06-15T10:00:00",
        dropoffDateTime:
          "2027-06-18T10:00:00",
      })
    );
  });

  it("preserves seconds in rental dates", async () => {
    const fetchPage = createFetcher();

    fetchPage.mockResolvedValue(
      createPage(1, 0, 50, [])
    );

    const service =
      new RentSystAvailabilityService(
        fetchPage
      );

    await service.searchAvailability(
      createSearch({
        pickupDateTime:
          "2027-06-15T10:00:30",
        dropoffDateTime:
          "2027-06-18T10:00:45",
      })
    );

    expect(fetchPage).toHaveBeenCalledWith(
      expect.objectContaining({
        pickupDateTime:
          "2027-06-15T10:00:30",
        dropoffDateTime:
          "2027-06-18T10:00:45",
      })
    );
  });

  it("preserves the API total price", async () => {
    const fetchPage = createFetcher();

    fetchPage.mockResolvedValue(
      createPage(1, 1, 50, [
        createVehicle("1001", "Economy", {
          price: "50.00",
          total_price: "120.00",
          count_days: 3,
        }),
      ])
    );

    const service =
      new RentSystAvailabilityService(
        fetchPage
      );

    const result =
      await service.searchAvailability(
        createSearch()
      );

    expect(result[0].pricing.totalPrice)
      .toBe(120);

    expect(result[0].pricing.totalPrice)
      .not.toBe(150);
  });
});

// ========================================
// PAGINATION INTEGRATION
// ========================================

describe("RentSyst availability pagination", () => {
  it("retrieves and maps multiple pages", async () => {
    const fetchPage = createFetcher();

    fetchPage
      .mockResolvedValueOnce(
        createPage(1, 3, 2, [
          createVehicle("1001"),
          createVehicle("1002", "Compact"),
        ])
      )
      .mockResolvedValueOnce(
        createPage(2, 3, 2, [
          createVehicle("1003", "SUV"),
        ])
      );

    const service =
      new RentSystAvailabilityService(
        fetchPage,
        { pageSize: 2 }
      );

    const result =
      await service.searchAvailability(
        createSearch()
      );

    expect(
      result.map((offer) => offer.vehicle.id)
    ).toEqual([
      "1001",
      "1002",
      "1003",
    ]);

    expect(fetchPage).toHaveBeenCalledTimes(2);

    expect(fetchPage.mock.calls[0][0].page)
      .toBe(1);

    expect(fetchPage.mock.calls[1][0].page)
      .toBe(2);
  });

  it("uses the configured page size", async () => {
    const fetchPage = createFetcher();

    fetchPage.mockResolvedValue(
      createPage(1, 0, 25, [])
    );

    const service =
      new RentSystAvailabilityService(
        fetchPage,
        { pageSize: 25 }
      );

    await service.searchAvailability(
      createSearch()
    );

    expect(fetchPage).toHaveBeenCalledWith(
      expect.objectContaining({
        perPage: 25,
      })
    );
  });

  it("enforces the configured page limit", async () => {
    const fetchPage = createFetcher();

    fetchPage.mockResolvedValue(
      createPage(1, 3, 1, [
        createVehicle("1001"),
      ])
    );

    const service =
      new RentSystAvailabilityService(
        fetchPage,
        {
          pageSize: 1,
          maxPages: 2,
        }
      );

    await expect(
      service.searchAvailability(
        createSearch()
      )
    ).rejects.toThrow(
      "RentSyst pagination limit exceeded"
    );

    expect(fetchPage).toHaveBeenCalledTimes(1);
  });

  it("rejects duplicate vehicles across pages", async () => {
    const fetchPage = createFetcher();

    fetchPage
      .mockResolvedValueOnce(
        createPage(1, 2, 1, [
          createVehicle("1001"),
        ])
      )
      .mockResolvedValueOnce(
        createPage(2, 2, 1, [
          createVehicle("1001"),
        ])
      );

    const service =
      new RentSystAvailabilityService(
        fetchPage,
        { pageSize: 1 }
      );

    await expect(
      service.searchAvailability(
        createSearch()
      )
    ).rejects.toThrow(
      "Duplicate RentSyst vehicle ID"
    );
  });
});

// ========================================
// CATEGORY FILTERING
// ========================================

describe("RentSyst availability categories", () => {
  it.each([
    ["economy", "1001"],
    ["compact", "1002"],
    ["suv", "1003"],
  ] as const)(
    "filters category %s",
    async (categoryKey, expectedId) => {
      const fetchPage = createFetcher();

      fetchPage.mockResolvedValue(
        createPage(1, 3, 50, [
          createVehicle("1001", "Economy"),
          createVehicle("1002", "Compact"),
          createVehicle("1003", "SUV"),
        ])
      );

      const service =
        new RentSystAvailabilityService(
          fetchPage
        );

      const result =
        await service.searchAvailability(
          createSearch({ categoryKey })
        );

      expect(result).toHaveLength(1);

      expect(result[0].vehicle.id)
        .toBe(expectedId);

      expect(result[0].vehicle.categoryKey)
        .toBe(categoryKey);
    }
  );

  it("finds matching vehicles on later pages", async () => {
    const fetchPage = createFetcher();

    fetchPage
      .mockResolvedValueOnce(
        createPage(1, 3, 1, [
          createVehicle("1001", "Compact"),
        ])
      )
      .mockResolvedValueOnce(
        createPage(2, 3, 1, [
          createVehicle("1002", "SUV"),
        ])
      )
      .mockResolvedValueOnce(
        createPage(3, 3, 1, [
          createVehicle("1003", "Economy"),
        ])
      );

    const service =
      new RentSystAvailabilityService(
        fetchPage,
        { pageSize: 1 }
      );

    const result =
      await service.searchAvailability(
        createSearch({
          categoryKey: "economy",
        })
      );

    expect(result).toHaveLength(1);

    expect(result[0].vehicle.id)
      .toBe("1003");

    expect(fetchPage).toHaveBeenCalledTimes(3);
  });

  it("returns all categories without a filter", async () => {
    const fetchPage = createFetcher();

    fetchPage.mockResolvedValue(
      createPage(1, 3, 50, [
        createVehicle("1001", "Economy"),
        createVehicle("1002", "Compact"),
        createVehicle("1003", "SUV"),
      ])
    );

    const service =
      new RentSystAvailabilityService(
        fetchPage
      );

    const result =
      await service.searchAvailability(
        createSearch()
      );

    expect(result).toHaveLength(3);
  });

  it("returns no offers when the category is unavailable", async () => {
    const fetchPage = createFetcher();

    fetchPage.mockResolvedValue(
      createPage(1, 1, 50, [
        createVehicle("1001", "Economy"),
      ])
    );

    const service =
      new RentSystAvailabilityService(
        fetchPage
      );

    await expect(
      service.searchAvailability(
        createSearch({
          categoryKey: "suv",
        })
      )
    ).resolves.toEqual([]);
  });
});

// ========================================
// EMPTY AVAILABILITY
// ========================================

describe("RentSyst empty availability", () => {
  it("returns an empty array for an empty fleet", async () => {
    const fetchPage = createFetcher();

    fetchPage.mockResolvedValue(
      createPage(1, 0, 50, [])
    );

    const service =
      new RentSystAvailabilityService(
        fetchPage
      );

    await expect(
      service.searchAvailability(
        createSearch()
      )
    ).resolves.toEqual([]);

    expect(fetchPage).toHaveBeenCalledTimes(1);
  });
});

// ========================================
// SEARCH VALIDATION
// ========================================

describe("RentSyst availability validation", () => {
  it.each([
    { pickupLocationId: "" },
    { pickupLocationId: "   " },
    { dropoffLocationId: "" },
    { dropoffLocationId: "   " },
  ])(
    "rejects invalid locations: %j",
    async (overrides) => {
      const fetchPage = createFetcher();

      const service =
        new RentSystAvailabilityService(
          fetchPage
        );

      await expect(
        service.searchAvailability(
          createSearch(overrides)
        )
      ).rejects.toThrow(
        "Invalid rental location"
      );

      expect(fetchPage).not.toHaveBeenCalled();
    }
  );

  it.each([
    "",
    "invalid-date",
    "2027-02-29T10:00",
    "2027-04-31T10:00",
    "2027-13-01T10:00",
    "2027-00-15T10:00",
    "2027-06-00T10:00",
    "2027-06-15T24:00",
    "2027-06-15T10:60",
    "2027-06-15T10:00:60",
    "2027-06-15T10:00Z",
    "2027-06-15",
  ])(
    "rejects invalid pickup date: %s",
    async (pickupDateTime) => {
      const fetchPage = createFetcher();

      const service =
        new RentSystAvailabilityService(
          fetchPage
        );

      await expect(
        service.searchAvailability(
          createSearch({ pickupDateTime })
        )
      ).rejects.toThrow(
        "Invalid rental date or time"
      );

      expect(fetchPage).not.toHaveBeenCalled();
    }
  );

  it("rejects an invalid dropoff date", async () => {
    const fetchPage = createFetcher();

    const service =
      new RentSystAvailabilityService(
        fetchPage
      );

    await expect(
      service.searchAvailability(
        createSearch({
          dropoffDateTime:
            "2027-06-31T10:00",
        })
      )
    ).rejects.toThrow(
      "Invalid rental date or time"
    );

    expect(fetchPage).not.toHaveBeenCalled();
  });

  it("accepts a valid leap-year date", async () => {
    const fetchPage = createFetcher();

    fetchPage.mockResolvedValue(
      createPage(1, 0, 50, [])
    );

    const service =
      new RentSystAvailabilityService(
        fetchPage
      );

    await expect(
      service.searchAvailability(
        createSearch({
          pickupDateTime:
            "2028-02-29T10:00",
          dropoffDateTime:
            "2028-03-01T10:00",
        })
      )
    ).resolves.toEqual([]);
  });

  it.each([
    "2027-06-14T10:00",
    "2027-06-15T10:00",
    "2027-06-15 10:00:00",
  ])(
    "rejects invalid rental period: %s",
    async (dropoffDateTime) => {
      const fetchPage = createFetcher();

      const service =
        new RentSystAvailabilityService(
          fetchPage
        );

      await expect(
        service.searchAvailability(
          createSearch({ dropoffDateTime })
        )
      ).rejects.toThrow(
        "Dropoff must be after pickup"
      );

      expect(fetchPage).not.toHaveBeenCalled();
    }
  );

  it("rejects unsupported vehicle categories", async () => {
    const fetchPage = createFetcher();

    const service =
      new RentSystAvailabilityService(
        fetchPage
      );

    const search = {
      ...createSearch(),
      categoryKey: "luxury",
    } as unknown as AvailabilitySearch;

    await expect(
      service.searchAvailability(search)
    ).rejects.toThrow(
      "Invalid rental vehicle category"
    );

    expect(fetchPage).not.toHaveBeenCalled();
  });

  it.each([
    20,
    80,
    25.5,
    NaN,
    Infinity,
  ])(
    "rejects invalid driver age: %s",
    async (driverAge) => {
      const fetchPage = createFetcher();

      const service =
        new RentSystAvailabilityService(
          fetchPage
        );

      await expect(
        service.searchAvailability(
          createSearch({ driverAge })
        )
      ).rejects.toThrow(
        "Invalid driver age"
      );

      expect(fetchPage).not.toHaveBeenCalled();
    }
  );

  it.each([21, 79, undefined])(
    "accepts supported driver age: %s",
    async (driverAge) => {
      const fetchPage = createFetcher();

      fetchPage.mockResolvedValue(
        createPage(1, 0, 50, [])
      );

      const service =
        new RentSystAvailabilityService(
          fetchPage
        );

      await expect(
        service.searchAvailability(
          createSearch({ driverAge })
        )
      ).resolves.toEqual([]);
    }
  );
});

// ========================================
// SERVICE CONFIGURATION
// ========================================

describe("RentSyst availability configuration", () => {
  it.each([
    0,
    -1,
    1.5,
    101,
    NaN,
    Infinity,
  ])(
    "rejects invalid page size: %s",
    (pageSize) => {
      expect(
        () =>
          new RentSystAvailabilityService(
            createFetcher(),
            { pageSize }
          )
      ).toThrow(
        "Invalid availability page size"
      );
    }
  );

  it.each([
    0,
    -1,
    1.5,
    101,
    NaN,
    Infinity,
  ])(
    "rejects invalid page limit: %s",
    (maxPages) => {
      expect(
        () =>
          new RentSystAvailabilityService(
            createFetcher(),
            { maxPages }
          )
      ).toThrow(
        "Invalid availability page limit"
      );
    }
  );
});

// ========================================
// ERROR HANDLING
// ========================================

describe("RentSyst availability failures", () => {
  it("propagates API request errors", async () => {
    const fetchPage = createFetcher();

    fetchPage.mockRejectedValue(
      new Error("Network failure")
    );

    const service =
      new RentSystAvailabilityService(
        fetchPage
      );

    await expect(
      service.searchAvailability(
        createSearch()
      )
    ).rejects.toThrow("Network failure");
  });

  it("rejects malformed API responses", async () => {
    const fetchPage = createFetcher();

    fetchPage.mockResolvedValue({
      vehicles: null,
    });

    const service =
      new RentSystAvailabilityService(
        fetchPage
      );

    await expect(
      service.searchAvailability(
        createSearch()
      )
    ).rejects.toThrow(
      "Invalid RentSyst availability page"
    );
  });

  it("rejects vehicles with invalid prices", async () => {
    const fetchPage = createFetcher();

    fetchPage.mockResolvedValue(
      createPage(1, 1, 50, [
        createVehicle("1001", "Economy", {
          total_price: "-50.00",
        }),
      ])
    );

    const service =
      new RentSystAvailabilityService(
        fetchPage
      );

    await expect(
      service.searchAvailability(
        createSearch()
      )
    ).rejects.toThrow(
      "Unable to map RentSyst vehicle"
    );
  });

  it("rejects unknown RentSyst groups", async () => {
    const fetchPage = createFetcher();

    fetchPage.mockResolvedValue(
      createPage(1, 1, 50, [
        createVehicle("1001", "Unknown group"),
      ])
    );

    const service =
      new RentSystAvailabilityService(
        fetchPage
      );

    await expect(
      service.searchAvailability(
        createSearch()
      )
    ).rejects.toThrow(
      "Unable to map RentSyst vehicle"
    );
  });

  it("rejects unsupported currencies", async () => {
    const fetchPage = createFetcher();

    fetchPage.mockResolvedValue(
      createPage(1, 1, 50, [
        createVehicle("1001", "Economy", {
          currency: "USD",
        }),
      ])
    );

    const service =
      new RentSystAvailabilityService(
        fetchPage
      );

    await expect(
      service.searchAvailability(
        createSearch()
      )
    ).rejects.toThrow(
      "Unable to map RentSyst vehicle"
    );
  });

  it("does not return partial availability", async () => {
    const fetchPage = createFetcher();

    fetchPage
      .mockResolvedValueOnce(
        createPage(1, 3, 1, [
          createVehicle("1001"),
        ])
      )
      .mockRejectedValueOnce(
        new Error("Page request failed")
      );

    const service =
      new RentSystAvailabilityService(
        fetchPage,
        { pageSize: 1 }
      );

    await expect(
      service.searchAvailability(
        createSearch()
      )
    ).rejects.toThrow(
      "Page request failed"
    );

    expect(fetchPage).toHaveBeenCalledTimes(2);
  });

  it("recovers after a failed search", async () => {
    const fetchPage = createFetcher();

    fetchPage
      .mockRejectedValueOnce(
        new Error("Network failure")
      )
      .mockResolvedValueOnce(
        createPage(1, 1, 50, [
          createVehicle("1001"),
        ])
      );

    const service =
      new RentSystAvailabilityService(
        fetchPage
      );

    await expect(
      service.searchAvailability(
        createSearch()
      )
    ).rejects.toThrow("Network failure");

    await expect(
      service.searchAvailability(
        createSearch()
      )
    ).resolves.toHaveLength(1);
  });
});

// ========================================
// CONCURRENT SEARCHES
// ========================================

describe("RentSyst concurrent availability searches", () => {
  it("keeps independent searches isolated", async () => {
    const fetchPage = createFetcher();

    fetchPage.mockImplementation(
      async (request) => {
        const id =
          request.pickupLocationId === "101"
            ? "1001"
            : "2001";

        return createPage(1, 1, 50, [
          createVehicle(id),
        ]);
      }
    );

    const service =
      new RentSystAvailabilityService(
        fetchPage
      );

    const [first, second] =
      await Promise.all([
        service.searchAvailability(
          createSearch({
            pickupLocationId: "101",
          })
        ),
        service.searchAvailability(
          createSearch({
            pickupLocationId: "201",
          })
        ),
      ]);

    expect(first[0].vehicle.id)
      .toBe("1001");

    expect(second[0].vehicle.id)
      .toBe("2001");

    expect(fetchPage).toHaveBeenCalledTimes(2);
  });
});
