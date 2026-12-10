
import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";

import { getRentSystToken } from "../rentsystAuth";

import {
  rentSystRequest,
  RentSystApiError,
} from "../rentsystClient";

// Mock authentication module
vi.mock("../rentsystAuth", () => ({
  getRentSystToken: vi.fn(),
}));

const mockGetToken = vi.mocked(getRentSystToken);

const mockFetch = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.resetAllMocks();

  mockGetToken.mockResolvedValue("mock-access-token");

  vi.stubGlobal("fetch", mockFetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

// ========================================
// SUCCESSFUL REQUESTS
// ========================================

describe("rentSystRequest - successful requests", () => {
  it("returns parsed JSON data", async () => {
    const mockData = {
      vehicles: [],
    };

    mockFetch.mockResolvedValue(
      Response.json(mockData)
    );

    const result = await rentSystRequest({
      version: "v2",
      path: "/booking/search",
    });

    expect(result).toEqual(mockData);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("retrieves an authentication token", async () => {
    mockFetch.mockResolvedValue(
      Response.json({})
    );

    await rentSystRequest({
      version: "v2",
      path: "/booking/search",
    });

    expect(mockGetToken).toHaveBeenCalledTimes(1);
  });

  it("includes authorization and accept headers", async () => {
    mockFetch.mockResolvedValue(
      Response.json({})
    );

    await rentSystRequest({
      version: "v2",
      path: "/booking/search",
    });

    const options = mockFetch.mock.calls[0][1];

    const headers = new Headers(options?.headers);

    expect(headers.get("Authorization")).toBe(
      "Bearer mock-access-token"
    );

    expect(headers.get("Accept")).toBe(
      "application/json"
    );
  });

  it("uses GET as the default method", async () => {
    mockFetch.mockResolvedValue(
      Response.json({})
    );

    await rentSystRequest({
      version: "v2",
      path: "/booking/search",
    });

    expect(
      mockFetch.mock.calls[0][1]?.method
    ).toBe("GET");
  });

  it("builds the correct URL with query parameters", async () => {
    mockFetch.mockResolvedValue(
      Response.json({})
    );

    await rentSystRequest({
      version: "v2",
      path: "/booking/search",
      query: {
        pickup_location: 123,
        return_location: 456,
        per_page: 50,
        lang: "en",
        category: undefined,
      },
    });

    const url = new URL(
      String(mockFetch.mock.calls[0][0])
    );

    expect(url.origin).toBe(
      "https://api.rentsyst.com"
    );

    expect(url.pathname).toBe(
      "/v2/booking/search"
    );

    expect(
      url.searchParams.get("pickup_location")
    ).toBe("123");

    expect(
      url.searchParams.get("return_location")
    ).toBe("456");

    expect(
      url.searchParams.get("per_page")
    ).toBe("50");

    expect(
      url.searchParams.get("lang")
    ).toBe("en");

    expect(
      url.searchParams.has("category")
    ).toBe(false);
  });

  it("supports v1 API paths", async () => {
    mockFetch.mockResolvedValue(
      Response.json({})
    );

    await rentSystRequest({
      version: "v1",
      path: "/booking/search",
    });

    const url = new URL(
      String(mockFetch.mock.calls[0][0])
    );

    expect(url.pathname).toBe(
      "/v1/booking/search"
    );
  });

  it("supports JSON POST requests", async () => {
    mockFetch.mockResolvedValue(
      Response.json({ status: "success" })
    );

    const body = {
      vehicle_id: "1001",
      pickup_location: "123",
    };

    await rentSystRequest({
      version: "v2",
      path: "/order/create",
      method: "POST",
      body,
    });

    const options = mockFetch.mock.calls[0][1];

    const headers = new Headers(options?.headers);

    expect(options?.method).toBe("POST");

    expect(headers.get("Content-Type")).toBe(
      "application/json"
    );

    expect(options?.body).toBe(
      JSON.stringify(body)
    );
  });

  it("supports FormData POST requests", async () => {
    mockFetch.mockResolvedValue(
      Response.json({ status: "success" })
    );

    const formData = new FormData();

    formData.append("vehicle_id", "1001");

    await rentSystRequest({
      version: "v1",
      path: "/order/create",
      method: "POST",
      body: formData,
    });

    const options = mockFetch.mock.calls[0][1];

    const headers = new Headers(options?.headers);

    expect(options?.body).toBe(formData);

    expect(headers.has("Content-Type")).toBe(false);
  });
});

// ========================================
// HTTP ERRORS
// ========================================

describe("rentSystRequest - HTTP errors", () => {
  it.each([400, 401, 403, 404, 500, 503])(
    "throws RentSystApiError for HTTP %i",
    async (status) => {
      mockFetch.mockResolvedValue(
        new Response(null, { status })
      );

      await expect(
        rentSystRequest({
          version: "v2",
          path: "/booking/search",
        })
      ).rejects.toMatchObject({
        name: "RentSystApiError",
        status,
      });
    }
  );

  it("preserves Retry-After for rate limits", async () => {
    mockFetch.mockResolvedValue(
      new Response(null, {
        status: 429,
        headers: {
          "Retry-After": "60",
        },
      })
    );

    await expect(
      rentSystRequest({
        version: "v2",
        path: "/booking/search",
      })
    ).rejects.toMatchObject({
      name: "RentSystApiError",
      status: 429,
      retryAfter: "60",
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("throws an instance of RentSystApiError", async () => {
    mockFetch.mockResolvedValue(
      new Response(null, {
        status: 500,
      })
    );

    await expect(
      rentSystRequest({
        version: "v2",
        path: "/booking/search",
      })
    ).rejects.toBeInstanceOf(RentSystApiError);
  });

  it("propagates network errors", async () => {
    mockFetch.mockRejectedValue(
      new Error("Network failure")
    );

    await expect(
      rentSystRequest({
        version: "v2",
        path: "/booking/search",
      })
    ).rejects.toThrow("Network failure");
  });

  it("rejects invalid JSON responses", async () => {
    mockFetch.mockResolvedValue(
      new Response("Not valid JSON", {
        status: 200,
      })
    );

    await expect(
      rentSystRequest({
        version: "v2",
        path: "/booking/search",
      })
    ).rejects.toBeInstanceOf(SyntaxError);
  });

  it("does not automatically retry failed POST requests", async () => {
    mockFetch.mockResolvedValue(
      new Response(null, {
        status: 503,
      })
    );

    await expect(
      rentSystRequest({
        version: "v2",
        path: "/order/create",
        method: "POST",
        body: {
          vehicle_id: "1001",
        },
      })
    ).rejects.toBeInstanceOf(RentSystApiError);

    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
});

// ========================================
// AUTHENTICATION ERRORS
// ========================================

describe("rentSystRequest - authentication", () => {
  it("does not send an API request if authentication fails", async () => {
    mockGetToken.mockRejectedValue(
      new Error("Authentication failed")
    );

    await expect(
      rentSystRequest({
        version: "v2",
        path: "/booking/search",
      })
    ).rejects.toThrow("Authentication failed");

    expect(mockFetch).not.toHaveBeenCalled();
  });
});

// ========================================
// REQUEST VALIDATION
// ========================================

describe("rentSystRequest - validation", () => {
  it("rejects GET requests with a body", async () => {
    await expect(
      rentSystRequest({
        version: "v2",
        path: "/booking/search",
        method: "GET",
        body: {},
      })
    ).rejects.toThrow(
      "GET requests cannot contain a body"
    );

    expect(mockFetch).not.toHaveBeenCalled();
    expect(mockGetToken).not.toHaveBeenCalled();
  });

  it.each([0, -100, 1.5, 60_001, NaN, Infinity])(
    "rejects invalid timeout %s",
    async (timeoutMs) => {
      await expect(
        rentSystRequest({
          version: "v2",
          path: "/booking/search",
          timeoutMs,
        })
      ).rejects.toThrow("Invalid request timeout");

      expect(mockFetch).not.toHaveBeenCalled();
    }
  );

  it.each([
    "../booking/search",
    "/booking/search?lang=en",
    "/booking/search#fragment",
  ])(
    "rejects invalid API path %s",
    async (path) => {
      await expect(
        rentSystRequest({
          version: "v2",
          path,
        })
      ).rejects.toThrow("Invalid RentSyst API path");

      expect(mockFetch).not.toHaveBeenCalled();
      expect(mockGetToken).not.toHaveBeenCalled();
    }
  );

  it("prevents automatic redirects", async () => {
    mockFetch.mockResolvedValue(
      Response.json({})
    );

    await rentSystRequest({
      version: "v2",
      path: "/booking/search",
    });

    expect(
      mockFetch.mock.calls[0][1]?.redirect
    ).toBe("error");
  });
});

// ========================================
// TIMEOUTS
// ========================================

describe("rentSystRequest - timeouts", () => {
  it("aborts requests that exceed the timeout", async () => {
    vi.useFakeTimers();

    mockFetch.mockImplementation(
      (_input, options) => {
        return new Promise<Response>(
          (_resolve, reject) => {
            options?.signal?.addEventListener(
              "abort",
              () => {
                reject(new Error("Request aborted"));
              },
              { once: true }
            );
          }
        );
      }
    );

    const request = rentSystRequest({
      version: "v2",
      path: "/booking/search",
      timeoutMs: 1000,
    });

    const assertion = expect(
      request
    ).rejects.toThrow(
      "RentSyst request timed out"
    );

    await vi.advanceTimersByTimeAsync(1000);

    await assertion;

    expect(
      mockFetch.mock.calls[0][1]?.signal?.aborted
    ).toBe(true);

    expect(vi.getTimerCount()).toBe(0);
  });

  it("clears the timeout after a successful request", async () => {
    vi.useFakeTimers();

    mockFetch.mockResolvedValue(
      Response.json({ status: "success" })
    );

    await rentSystRequest({
      version: "v2",
      path: "/booking/search",
    });

    expect(vi.getTimerCount()).toBe(0);
  });
});
