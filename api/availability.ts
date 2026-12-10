import type {
  AvailabilitySearch,
} from "../src/booking/models/AvailabilitySearch";

import type {
  VehicleOffer,
} from "../src/booking/models/VehicleOffer";

import {
  validateSearch,
} from "../server/rentsystAvailabilityService";

import {
  RentSystApiError,
} from "../server/rentsystClient";

// ========================================
// TYPES
// ========================================

type AvailabilitySearcher = {
  searchAvailability(
    search: AvailabilitySearch
  ): Promise<VehicleOffer[]>;
};

type AvailabilityHandlerOptions = {
  service?: AvailabilitySearcher;
};

// ========================================
// RESPONSE HELPERS
// ========================================

function jsonResponse(
  body: unknown,
  status = 200,
  headers: Record<string, string> = {}
): Response {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

// ========================================
// REQUEST VALIDATION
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

function isAvailabilitySearch(
  value: unknown
): value is AvailabilitySearch {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.pickupLocationId === "string" &&
    typeof value.dropoffLocationId === "string" &&
    typeof value.pickupDateTime === "string" &&
    typeof value.dropoffDateTime === "string" &&
    (
      value.driverAge === undefined ||
      typeof value.driverAge === "number"
    ) &&
    (
      value.categoryKey === undefined ||
      value.categoryKey === "economy" ||
      value.categoryKey === "compact" ||
      value.categoryKey === "suv"
    )
  );
}

// ========================================
// ERROR HANDLING
// ========================================

function handleAvailabilityError(
  error: unknown
): Response {
  if (error instanceof RentSystApiError) {
    if (error.status === 429) {
      return jsonResponse(
        {
          error:
            "Availability service is temporarily busy",
          code: "UPSTREAM_RATE_LIMIT",
        },
        503
      );
    }

    if (
      error.status === 401 ||
      error.status === 403
    ) {
      return jsonResponse(
        {
          error:
            "Availability service is temporarily unavailable",
          code: "UPSTREAM_AUTH_ERROR",
        },
        502
      );
    }
  }

  return jsonResponse(
    {
      error: "Unable to search availability",
      code: "AVAILABILITY_SEARCH_FAILED",
    },
    502
  );
}

// ========================================
// HANDLER FACTORY
// ========================================

export function createAvailabilityHandler(
  options: AvailabilityHandlerOptions = {}
) {
  const service = options.service;

  return {
    async fetch(
      request: Request
    ): Promise<Response> {

      // --------------------------------
      // HTTP METHOD
      // --------------------------------

      if (request.method !== "POST") {
        return jsonResponse(
          {
            error: "Method not allowed",
            code: "METHOD_NOT_ALLOWED",
          },
          405,
          {
            Allow: "POST",
          }
        );
      }

      // --------------------------------
      // CONTENT TYPE
      // --------------------------------

      const contentType = request.headers
        .get("Content-Type")
        ?.split(";")[0]
        .trim()
        .toLowerCase();

      if (contentType !== "application/json") {
        return jsonResponse(
          {
            error: "Content-Type must be application/json",
            code: "UNSUPPORTED_MEDIA_TYPE",
          },
          415
        );
      }

      // --------------------------------
      // JSON BODY
      // --------------------------------

      let body: unknown;

      try {
        body = await request.json();
      } catch {
        return jsonResponse(
          {
            error: "Invalid JSON body",
            code: "INVALID_JSON",
          },
          400
        );
      }

      // --------------------------------
      // REQUEST STRUCTURE
      // --------------------------------

      if (!isAvailabilitySearch(body)) {
        return jsonResponse(
          {
            error: "Missing or invalid search fields",
            code: "INVALID_SEARCH_FIELDS",
          },
          400
        );
      }

      // --------------------------------
      // BUSINESS VALIDATION
      // --------------------------------

      try {
        validateSearch(body);
      } catch (error) {
        return jsonResponse(
          {
            error:
              error instanceof Error
                ? error.message
                : "Invalid search parameters",
            code: "INVALID_SEARCH_PARAMETERS",
          },
          400
        );
      }

      // --------------------------------
      // INTEGRATION STATUS
      // --------------------------------

      if (!service) {
        return jsonResponse(
          {
            error:
              "Live availability is not configured",
            code: "AVAILABILITY_NOT_CONFIGURED",
          },
          503
        );
      }

      // --------------------------------
      // AVAILABILITY SEARCH
      // --------------------------------

      try {
        const offers =
          await service.searchAvailability(body);

        return jsonResponse({
          offers,
        });
      } catch (error) {
        return handleAvailabilityError(error);
      }
    },
  };
}

// ========================================
// PRODUCTION ENTRY POINT
// ========================================

// Live RentSyst integration remains disabled
// until the API contract and fleet configuration
// have been verified.

export default createAvailabilityHandler();
