
import { describe, it, expect, vi } from "vitest";

import {
  fetchAllRentSystPages,
} from "../rentsystPagination";

// ========================================
// TEST HELPERS
// ========================================

function createVehicle(id: string) {
  return { id };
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

function createPageFetcher() {
  return vi.fn<
    (page: number) => Promise<unknown>
  >();
}

// ========================================
// SUCCESSFUL PAGINATION
// ========================================

describe("RentSyst successful pagination", () => {
  it("returns vehicles from a single page", async () => {
    const vehicles = [
      createVehicle("1001"),
      createVehicle("1002"),
      createVehicle("1003"),
    ];

    const fetchPage = createPageFetcher();

    fetchPage.mockResolvedValue(
      createPage(1, 3, 50, vehicles)
    );

    const result =
      await fetchAllRentSystPages(fetchPage);

    expect(result).toEqual(vehicles);

    expect(fetchPage).toHaveBeenCalledTimes(1);

    expect(fetchPage).toHaveBeenCalledWith(1);
  });

  it("combines vehicles from multiple pages", async () => {
    const first = [
      createVehicle("1001"),
      createVehicle("1002"),
    ];

    const second = [
      createVehicle("1003"),
      createVehicle("1004"),
    ];

    const third = [
      createVehicle("1005"),
    ];

    const fetchPage = createPageFetcher();

    fetchPage
      .mockResolvedValueOnce(
        createPage(1, 5, 2, first)
      )
      .mockResolvedValueOnce(
        createPage(2, 5, 2, second)
      )
      .mockResolvedValueOnce(
        createPage(3, 5, 2, third)
      );

    const result =
      await fetchAllRentSystPages(fetchPage);

    expect(result).toEqual([
      ...first,
      ...second,
      ...third,
    ]);

    expect(fetchPage).toHaveBeenCalledTimes(3);

    expect(fetchPage.mock.calls).toEqual([
      [1],
      [2],
      [3],
    ]);
  });

  it("retrieves all 120 vehicles across three pages", async () => {
    const vehicles = Array.from(
      { length: 120 },
      (_, index) =>
        createVehicle(String(index + 1))
    );

    const fetchPage = createPageFetcher();

    fetchPage.mockImplementation(
      async (page) => {
        const start = (page - 1) * 50;

        return createPage(
          page,
          120,
          50,
          vehicles.slice(start, start + 50)
        );
      }
    );

    const result =
      await fetchAllRentSystPages(fetchPage);

    expect(result).toHaveLength(120);

    expect(result).toEqual(vehicles);

    expect(fetchPage).toHaveBeenCalledTimes(3);
  });

  it("handles an exact multiple of the page size", async () => {
    const fetchPage = createPageFetcher();

    fetchPage
      .mockResolvedValueOnce(
        createPage(1, 4, 2, [
          createVehicle("1001"),
          createVehicle("1002"),
        ])
      )
      .mockResolvedValueOnce(
        createPage(2, 4, 2, [
          createVehicle("1003"),
          createVehicle("1004"),
        ])
      );

    const result =
      await fetchAllRentSystPages(fetchPage);

    expect(result).toHaveLength(4);

    expect(fetchPage).toHaveBeenCalledTimes(2);
  });

  it("preserves complete vehicle objects", async () => {
    const vehicle = {
      id: "1001",
      brand: "Toyota",
      mark: "Aygo",
      group: "Economy",
      price: "35.00",
      total_price: "105.00",
    };

    const fetchPage = createPageFetcher();

    fetchPage.mockResolvedValue(
      createPage(1, 1, 50, [vehicle])
    );

    const result =
      await fetchAllRentSystPages(fetchPage);

    expect(result).toEqual([vehicle]);
  });
});

// ========================================
// EMPTY RESULTS
// ========================================

describe("RentSyst empty pagination", () => {
  it("returns an empty array when no vehicles exist", async () => {
    const fetchPage = createPageFetcher();

    fetchPage.mockResolvedValue(
      createPage(1, 0, 50, [])
    );

    const result =
      await fetchAllRentSystPages(fetchPage);

    expect(result).toEqual([]);

    expect(fetchPage).toHaveBeenCalledTimes(1);
  });

  it("accepts one empty page", async () => {
    const page = createPage(1, 0, 50, []);

    page.pagination.count_pages = 1;

    const fetchPage = createPageFetcher();

    fetchPage.mockResolvedValue(page);

    await expect(
      fetchAllRentSystPages(fetchPage)
    ).resolves.toEqual([]);

    expect(fetchPage).toHaveBeenCalledTimes(1);
  });

  it("rejects inconsistent empty pagination", async () => {
    const page = createPage(1, 0, 50, []);

    page.pagination.count_pages = 2;

    const fetchPage = createPageFetcher();

    fetchPage.mockResolvedValue(page);

    await expect(
      fetchAllRentSystPages(fetchPage)
    ).rejects.toThrow(
      "Invalid empty RentSyst pagination"
    );
  });
});

// ========================================
// PAGE LIMITS
// ========================================

describe("RentSyst pagination limits", () => {
  it.each([
    0,
    -1,
    1.5,
    NaN,
    Infinity,
    1001,
  ])(
    "rejects invalid maxPages: %s",
    async (maxPages) => {
      const fetchPage = createPageFetcher();

      await expect(
        fetchAllRentSystPages(fetchPage, {
          maxPages,
        })
      ).rejects.toThrow(
        "Invalid pagination page limit"
      );

      expect(fetchPage).not.toHaveBeenCalled();
    }
  );

  it("rejects responses exceeding the configured limit", async () => {
    const fetchPage = createPageFetcher();

    fetchPage.mockResolvedValue(
      createPage(1, 10, 2, [
        createVehicle("1001"),
        createVehicle("1002"),
      ])
    );

    await expect(
      fetchAllRentSystPages(fetchPage, {
        maxPages: 3,
      })
    ).rejects.toThrow(
      "RentSyst pagination limit exceeded"
    );

    expect(fetchPage).toHaveBeenCalledTimes(1);
  });

  it("accepts a response exactly at the configured limit", async () => {
    const fetchPage = createPageFetcher();

    fetchPage
      .mockResolvedValueOnce(
        createPage(1, 2, 1, [
          createVehicle("1001"),
        ])
      )
      .mockResolvedValueOnce(
        createPage(2, 2, 1, [
          createVehicle("1002"),
        ])
      );

    await expect(
      fetchAllRentSystPages(fetchPage, {
        maxPages: 2,
      })
    ).resolves.toHaveLength(2);
  });

  it("enforces the default page limit", async () => {
    const fetchPage = createPageFetcher();

    fetchPage.mockResolvedValue(
      createPage(1, 101, 1, [
        createVehicle("1001"),
      ])
    );

    await expect(
      fetchAllRentSystPages(fetchPage)
    ).rejects.toThrow(
      "RentSyst pagination limit exceeded"
    );

    expect(fetchPage).toHaveBeenCalledTimes(1);
  });
});

// ========================================
// MALFORMED RESPONSES
// ========================================

describe("RentSyst pagination response validation", () => {
  it.each([
    null,
    undefined,
    [],
    {},
    "invalid",
    { vehicles: null },
    { vehicles: {} },
  ].map((value) => ({ value })))(
    "rejects invalid availability page: $value",
    async ({ value }) => {
      const fetchPage = createPageFetcher();

      fetchPage.mockResolvedValue(value);

      await expect(
        fetchAllRentSystPages(fetchPage)
      ).rejects.toThrow(
        "Invalid RentSyst availability page"
      );
    }
  );

  it.each([
    null,
    undefined,
    [],
    "invalid",
  ].map((value) => ({ value })))(
    "rejects invalid pagination metadata: $value",
    async ({ value }) => {
      const fetchPage = createPageFetcher();

      fetchPage.mockResolvedValue({
        vehicles: [],
        pagination: value,
      });

      await expect(
        fetchAllRentSystPages(fetchPage)
      ).rejects.toThrow(
        "Invalid RentSyst pagination metadata"
      );
    }
  );

  it("rejects missing pagination fields", async () => {
    const fetchPage = createPageFetcher();

    fetchPage.mockResolvedValue({
      vehicles: [],
      pagination: {},
    });

    await expect(
      fetchAllRentSystPages(fetchPage)
    ).rejects.toThrow(
      "Invalid RentSyst pagination values"
    );
  });

  it.each([
    ["total_count", -1],
    ["total_count", "5"],
    ["per_page", 0],
    ["per_page", 1.5],
    ["page", 0],
    ["page", -1],
    ["count_pages", -1],
    ["begin", -1],
    ["end", Infinity],
  ] as const)(
    "rejects invalid %s value: %s",
    async (field, value) => {
      const page = createPage(1, 1, 50, [
        createVehicle("1001"),
      ]);

      const fetchPage = createPageFetcher();

      fetchPage.mockResolvedValue({
        ...page,
        pagination: {
          ...page.pagination,
          [field]: value,
        },
      });

      await expect(
        fetchAllRentSystPages(fetchPage)
      ).rejects.toThrow(
        "Invalid RentSyst pagination values"
      );
    }
  );
});

// ========================================
// INCONSISTENT METADATA
// ========================================

describe("RentSyst pagination consistency", () => {
  it.each([
    ["count_pages", 5],
    ["begin", 2],
    ["end", 10],
    ["page", 3],
  ] as const)(
    "rejects inconsistent %s: %s",
    async (field, value) => {
      const page = createPage(1, 4, 2, [
        createVehicle("1001"),
        createVehicle("1002"),
      ]);

      const fetchPage = createPageFetcher();

      fetchPage.mockResolvedValue({
        ...page,
        pagination: {
          ...page.pagination,
          [field]: value,
        },
      });

      await expect(
        fetchAllRentSystPages(fetchPage)
      ).rejects.toThrow(
        "Inconsistent RentSyst pagination"
      );
    }
  );

  it("rejects an unexpected first page number", async () => {
    const fetchPage = createPageFetcher();

    fetchPage.mockResolvedValue(
      createPage(2, 4, 2, [
        createVehicle("1003"),
        createVehicle("1004"),
      ])
    );

    await expect(
      fetchAllRentSystPages(fetchPage)
    ).rejects.toThrow(
      "Unexpected RentSyst page number"
    );
  });

  it("rejects a repeated page number", async () => {
    const first = createPage(1, 4, 2, [
      createVehicle("1001"),
      createVehicle("1002"),
    ]);

    const fetchPage = createPageFetcher();

    fetchPage.mockResolvedValue(first);

    await expect(
      fetchAllRentSystPages(fetchPage)
    ).rejects.toThrow(
      "Unexpected RentSyst page number"
    );

    expect(fetchPage).toHaveBeenCalledTimes(2);
  });

  it("rejects a changed total vehicle count", async () => {
    const fetchPage = createPageFetcher();

    fetchPage
      .mockResolvedValueOnce(
        createPage(1, 4, 2, [
          createVehicle("1001"),
          createVehicle("1002"),
        ])
      )
      .mockResolvedValueOnce(
        createPage(2, 5, 2, [
          createVehicle("1003"),
          createVehicle("1004"),
        ])
      );

    await expect(
      fetchAllRentSystPages(fetchPage)
    ).rejects.toThrow(
      "RentSyst pagination changed during retrieval"
    );
  });

  it("rejects a changed page size", async () => {
    const fetchPage = createPageFetcher();

    fetchPage
      .mockResolvedValueOnce(
        createPage(1, 4, 2, [
          createVehicle("1001"),
          createVehicle("1002"),
        ])
      )
      .mockResolvedValueOnce(
        createPage(2, 4, 3, [
          createVehicle("1004"),
        ])
      );

    await expect(
      fetchAllRentSystPages(fetchPage)
    ).rejects.toThrow(
      "RentSyst pagination changed during retrieval"
    );
  });

  it("rejects fewer vehicles than expected", async () => {
    const fetchPage = createPageFetcher();

    fetchPage.mockResolvedValue(
      createPage(1, 2, 50, [
        createVehicle("1001"),
      ])
    );

    await expect(
      fetchAllRentSystPages(fetchPage)
    ).rejects.toThrow(
      "RentSyst page vehicle count mismatch"
    );
  });

  it("rejects more vehicles than expected", async () => {
    const fetchPage = createPageFetcher();

    fetchPage.mockResolvedValue(
      createPage(1, 1, 50, [
        createVehicle("1001"),
        createVehicle("1002"),
      ])
    );

    await expect(
      fetchAllRentSystPages(fetchPage)
    ).rejects.toThrow(
      "RentSyst page vehicle count mismatch"
    );
  });
});

// ========================================
// VEHICLE ID VALIDATION
// ========================================

describe("RentSyst pagination vehicle IDs", () => {
  it.each([
    null,
    [],
    {},
    { id: null },
    { id: 1001 },
    { id: "" },
    { id: "   " },
  ].map((value) => ({ value })))(
    "rejects invalid vehicle ID: $value",
    async ({ value }) => {
      const fetchPage = createPageFetcher();

      fetchPage.mockResolvedValue(
        createPage(1, 1, 50, [value])
      );

      await expect(
        fetchAllRentSystPages(fetchPage)
      ).rejects.toThrow(
        "Invalid RentSyst vehicle ID"
      );
    }
  );

  it("rejects duplicate IDs within a page", async () => {
    const fetchPage = createPageFetcher();

    fetchPage.mockResolvedValue(
      createPage(1, 2, 50, [
        createVehicle("1001"),
        createVehicle("1001"),
      ])
    );

    await expect(
      fetchAllRentSystPages(fetchPage)
    ).rejects.toThrow(
      "Duplicate RentSyst vehicle ID"
    );
  });

  it("rejects duplicate IDs across pages", async () => {
    const fetchPage = createPageFetcher();

    fetchPage
      .mockResolvedValueOnce(
        createPage(1, 4, 2, [
          createVehicle("1001"),
          createVehicle("1002"),
        ])
      )
      .mockResolvedValueOnce(
        createPage(2, 4, 2, [
          createVehicle("1002"),
          createVehicle("1003"),
        ])
      );

    await expect(
      fetchAllRentSystPages(fetchPage)
    ).rejects.toThrow(
      "Duplicate RentSyst vehicle ID"
    );
  });

  it("detects duplicates after trimming whitespace", async () => {
    const fetchPage = createPageFetcher();

    fetchPage.mockResolvedValue(
      createPage(1, 2, 50, [
        createVehicle("1001"),
        createVehicle(" 1001 "),
      ])
    );

    await expect(
      fetchAllRentSystPages(fetchPage)
    ).rejects.toThrow(
      "Duplicate RentSyst vehicle ID"
    );
  });
});

// ========================================
// REQUEST FAILURES
// ========================================

describe("RentSyst pagination failures", () => {
  it("propagates first-page request errors", async () => {
    const fetchPage = createPageFetcher();

    fetchPage.mockRejectedValue(
      new Error("Network failure")
    );

    await expect(
      fetchAllRentSystPages(fetchPage)
    ).rejects.toThrow("Network failure");

    expect(fetchPage).toHaveBeenCalledTimes(1);
  });

  it("rejects instead of returning partial results", async () => {
    const fetchPage = createPageFetcher();

    fetchPage
      .mockResolvedValueOnce(
        createPage(1, 6, 2, [
          createVehicle("1001"),
          createVehicle("1002"),
        ])
      )
      .mockRejectedValueOnce(
        new Error("Page request failed")
      );

    await expect(
      fetchAllRentSystPages(fetchPage)
    ).rejects.toThrow("Page request failed");

    expect(fetchPage.mock.calls).toEqual([
      [1],
      [2],
    ]);
  });

  it("supports a new search after a failed search", async () => {
    const fetchPage = createPageFetcher();

    fetchPage
      .mockResolvedValueOnce(
        createPage(1, 2, 1, [
          createVehicle("1001"),
        ])
      )
      .mockRejectedValueOnce(
        new Error("Network failure")
      )
      .mockResolvedValueOnce(
        createPage(1, 1, 50, [
          createVehicle("1001"),
        ])
      );

    await expect(
      fetchAllRentSystPages(fetchPage)
    ).rejects.toThrow("Network failure");

    await expect(
      fetchAllRentSystPages(fetchPage)
    ).resolves.toEqual([
      createVehicle("1001"),
    ]);

    expect(fetchPage.mock.calls).toEqual([
      [1],
      [2],
      [1],
    ]);
  });
});
