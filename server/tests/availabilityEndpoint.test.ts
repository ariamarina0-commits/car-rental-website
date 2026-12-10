
import { describe, it, expect, vi } from "vitest";

import availabilityHandler, {
  createAvailabilityHandler,
} from "../../api/availability";

import {
  RentSystApiError,
} from "../rentsystClient";

import type {
  AvailabilitySearch,
} from "../../src/booking/models/AvailabilitySearch";

import type {
  VehicleOffer,
} from "../../src/booking/models/VehicleOffer";

// ========================================
// TEST HELPERS
// ========================================

const API_URL =
  "http://localhost/api/availability";

const validSearch: AvailabilitySearch = {
  pickupLocationId: "101",
  dropoffLocationId: "102",
  pickupDateTime: "2027-06-15T10:00",
  dropoffDateTime: "2027-06-18T10:00",
  driverAge: 28,
  categoryKey: "economy",
};

const validOffer: VehicleOffer = {
  vehicle: {
    id: "1001",
    name: "Toyota Aygo",
    category: "Economy",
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
};

function createRequest(
  body: unknown = validSearch
): Request {
  return new Request(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

function createService() {
  return {
    searchAvailability: vi.fn<
      (
        search: AvailabilitySearch
      ) => Promise<VehicleOffer[]>
    >(),
  };
}

// ========================================
// SUCCESSFUL RESPONSES
// ========================================

describe("Availability endpoint success", () => {
  it("returns normalized vehicle offers", async () => {
    const service = createService();

    service.searchAvailability
      .mockResolvedValue([validOffer]);

    const handler =
      createAvailabilityHandler({ service });

    const response = await handler.fetch(
      createRequest()
    );

    expect(response.status).toBe(200);

    expect(await response.json()).toEqual({
      offers: [validOffer],
    });

    expect(
      service.searchAvailability
    ).toHaveBeenCalledWith(validSearch);
  });

  it("returns empty offers when no vehicles are available", async () => {
    const service = createService();

    service.searchAvailability
      .mockResolvedValue([]);

    const handler =
      createAvailabilityHandler({ service });

    const response = await handler.fetch(
      createRequest()
    );

    expect(response.status).toBe(200);

    expect(await response.json()).toEqual({
      offers: [],
    });
  });

  it("prevents caching availability responses", async () => {
    const service = createService();

    service.searchAvailability
      .mockResolvedValue([]);

    const handler =
      createAvailabilityHandler({ service });

    const response = await handler.fetch(
      createRequest()
    );

    expect(
      response.headers.get("Cache-Control")
    ).toBe("no-store");
  });
});

// ========================================
// HTTP VALIDATION
// ========================================

describe("Availability endpoint HTTP validation", () => {
  it.each(["GET", "PUT", "DELETE", "PATCH"])(
    "rejects unsupported method %s",
    async (method) => {
      const service = createService();

      const handler =
        createAvailabilityHandler({ service });

      const response = await handler.fetch(
        new Request(API_URL, { method })
      );

      expect(response.status).toBe(405);

      expect(
        response.headers.get("Allow")
      ).toBe("POST");

      expect(
        service.searchAvailability
      ).not.toHaveBeenCalled();
    }
  );

  it("rejects unsupported content types", async () => {
    const service = createService();

    const handler =
      createAvailabilityHandler({ service });

    const response = await handler.fetch(
      new Request(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain",
        },
        body: "invalid",
      })
    );

    expect(response.status).toBe(415);

    expect(
      service.searchAvailability
    ).not.toHaveBeenCalled();
  });

  it("accepts JSON with charset", async () => {
    const service = createService();

    service.searchAvailability
      .mockResolvedValue([]);

    const handler =
      createAvailabilityHandler({ service });

    const response = await handler.fetch(
      new Request(API_URL, {
        method: "POST",
        headers: {
          "Content-Type":
            "application/json; charset=utf-8",
        },
        body: JSON.stringify(validSearch),
      })
    );

    expect(response.status).toBe(200);
  });

  it("rejects malformed JSON", async () => {
    const service = createService();

    const handler =
      createAvailabilityHandler({ service });

    const response = await handler.fetch(
      new Request(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: "{invalid-json",
      })
    );

    expect(response.status).toBe(400);

    expect(await response.json()).toMatchObject({
      code: "INVALID_JSON",
    });

    expect(
      service.searchAvailability
    ).not.toHaveBeenCalled();
  });
});

// ========================================
// REQUEST VALIDATION
// ========================================

describe("Availability endpoint request validation", () => {
  it.each([
    null,
    [],
    {},
    {
      ...validSearch,
      pickupLocationId: 101,
    },
    {
      ...validSearch,
      categoryKey: "luxury",
    },
    {
      ...validSearch,
      driverAge: "28",
    },
  ].map((body) => ({ body })))(
    "rejects invalid request structure",
    async ({ body }) => {
      const service = createService();

      const handler =
        createAvailabilityHandler({ service });

      const response = await handler.fetch(
        createRequest(body)
      );

      expect(response.status).toBe(400);

      expect(await response.json()).toMatchObject({
        code: "INVALID_SEARCH_FIELDS",
      });

      expect(
        service.searchAvailability
      ).not.toHaveBeenCalled();
    }
  );

  it.each([
    { pickupLocationId: "" },
    { pickupDateTime: "2027-02-29T10:00" },
    { dropoffDateTime: "2027-06-14T10:00" },
    { driverAge: 18 },
  ])(
    "rejects invalid search parameters",
    async (overrides) => {
      const service = createService();

      const handler =
        createAvailabilityHandler({ service });

      const response = await handler.fetch(
        createRequest({
          ...validSearch,
          ...overrides,
        })
      );

      expect(response.status).toBe(400);

      expect(await response.json()).toMatchObject({
        code: "INVALID_SEARCH_PARAMETERS",
      });

      expect(
        service.searchAvailability
      ).not.toHaveBeenCalled();
    }
  );
});

// ========================================
// DISABLED LIVE INTEGRATION
// ========================================

describe("Availability production configuration", () => {
  it("returns 503 when live integration is disabled", async () => {
    const response =
      await availabilityHandler.fetch(
        createRequest()
      );

    expect(response.status).toBe(503);

    expect(await response.json()).toMatchObject({
      code: "AVAILABILITY_NOT_CONFIGURED",
    });
  });

  it("validates requests even when integration is disabled", async () => {
    const response =
      await availabilityHandler.fetch(
        createRequest({})
      );

    expect(response.status).toBe(400);
  });
});

// ========================================
// UPSTREAM ERROR HANDLING
// ========================================

describe("Availability endpoint error handling", () => {
  it("handles upstream rate limits", async () => {
    const service = createService();

    service.searchAvailability.mockRejectedValue(
      new RentSystApiError(
        "Rate limit reached",
        429
      )
    );

    const handler =
      createAvailabilityHandler({ service });

    const response = await handler.fetch(
      createRequest()
    );

    expect(response.status).toBe(503);

    expect(await response.json()).toMatchObject({
      code: "UPSTREAM_RATE_LIMIT",
    });
  });

  it.each([401, 403])(
    "handles upstream authentication error %s",
    async (status) => {
      const service = createService();

      service.searchAvailability.mockRejectedValue(
        new RentSystApiError(
          "Authentication failed",
          status
        )
      );

      const handler =
        createAvailabilityHandler({ service });

      const response = await handler.fetch(
        createRequest()
      );

      expect(response.status).toBe(502);

      expect(await response.json()).toMatchObject({
        code: "UPSTREAM_AUTH_ERROR",
      });
    }
  );

  it("handles unexpected upstream failures", async () => {
    const service = createService();

    service.searchAvailability.mockRejectedValue(
      new Error("Network failure")
    );

    const handler =
      createAvailabilityHandler({ service });

    const response = await handler.fetch(
      createRequest()
    );

    expect(response.status).toBe(502);

    expect(await response.json()).toMatchObject({
      code: "AVAILABILITY_SEARCH_FAILED",
    });
  });

  it("does not expose internal error details", async () => {
    const service = createService();

    service.searchAvailability.mockRejectedValue(
      new Error("Sensitive internal information")
    );

    const handler =
      createAvailabilityHandler({ service });

    const response = await handler.fetch(
      createRequest()
    );

    const body = await response.text();

    expect(body).not.toContain(
      "Sensitive internal information"
    );

    expect(response.status).toBe(502);
  });
});
