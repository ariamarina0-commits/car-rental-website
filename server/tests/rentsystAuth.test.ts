
import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";

const mockFetch = vi.fn<typeof fetch>();

async function loadAuth() {
  const { getRentSystToken } = await import(
    "../rentsystAuth"
  );

  return getRentSystToken;
}

function tokenResponse(
  token = "mock-access-token",
  expiresIn = 3600
): Response {
  return Response.json({
    access_token: token,
    expires_in: expiresIn,
  });
}

beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();

  vi.stubGlobal("fetch", mockFetch);

  vi.stubEnv(
    "RENTSYST_CLIENT_ID",
    "test-client-id"
  );

  vi.stubEnv(
    "RENTSYST_CLIENT_SECRET",
    "test-client-secret"
  );

  vi.useFakeTimers();

  vi.setSystemTime(
    new Date("2026-01-01T10:00:00Z")
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

// ========================================
// SUCCESSFUL AUTHENTICATION
// ========================================

describe("RentSyst authentication", () => {
  it("returns a valid access token", async () => {
    mockFetch.mockResolvedValue(
      tokenResponse()
    );

    const getToken = await loadAuth();

    await expect(getToken()).resolves.toBe(
      "mock-access-token"
    );
  });

  it("uses the correct authentication endpoint", async () => {
    mockFetch.mockResolvedValue(
      tokenResponse()
    );

    const getToken = await loadAuth();

    await getToken();

    expect(mockFetch).toHaveBeenCalledWith(
      "https://api.rentsyst.com/v2/oauth2/token",
      expect.objectContaining({
        method: "POST",
        redirect: "error",
      })
    );
  });

  it("sends the correct authentication payload", async () => {
    mockFetch.mockResolvedValue(
      tokenResponse()
    );

    const getToken = await loadAuth();

    await getToken();

    const options = mockFetch.mock.calls[0][1];

    expect(options?.body).toBe(
      JSON.stringify({
        client_id: "test-client-id",
        client_secret: "test-client-secret",
        grant_type: "client_credentials",
        scope: "booking",
      })
    );
  });

  it("sends the correct request headers", async () => {
    mockFetch.mockResolvedValue(
      tokenResponse()
    );

    const getToken = await loadAuth();

    await getToken();

    const headers = new Headers(
      mockFetch.mock.calls[0][1]?.headers
    );

    expect(headers.get("Content-Type")).toBe(
      "application/json"
    );

    expect(headers.get("Accept")).toBe(
      "application/json"
    );
  });
});

// ========================================
// MISSING CREDENTIALS
// ========================================

describe("RentSyst credentials", () => {
  it.each([
    "RENTSYST_CLIENT_ID",
    "RENTSYST_CLIENT_SECRET",
  ])(
    "rejects missing credential %s",
    async (credential) => {
      vi.stubEnv(credential, undefined);

      const getToken = await loadAuth();

      await expect(getToken()).rejects.toThrow(
        "RentSyst credentials are missing"
      );

      expect(mockFetch).not.toHaveBeenCalled();
    }
  );
});

// ========================================
// TOKEN RESPONSE VALIDATION
// ========================================

describe("RentSyst token validation", () => {
  it.each([
    null,
    [],
    {},
    "invalid response",
    {
      access_token: "",
      expires_in: 3600,
    },
    {
      access_token: "   ",
      expires_in: 3600,
    },
    {
      access_token: "invalid token",
      expires_in: 3600,
    },
    {
      access_token: 123,
      expires_in: 3600,
    },
    {
      access_token: "valid-token",
    },
    {
      access_token: "valid-token",
      expires_in: 0,
    },
    {
      access_token: "valid-token",
      expires_in: -100,
    },
    {
      access_token: "valid-token",
      expires_in: 1.5,
    },
    {
      access_token: "valid-token",
      expires_in: "3600",
    },
    {
      access_token: "valid-token",
      expires_in: null,
    },
    {
      access_token: "valid-token",
      expires_in: Number.MAX_SAFE_INTEGER,
    },
  ].map((value) => ({ value })))(
    "rejects invalid token response: $value",
    async ({ value }) => {
      mockFetch.mockResolvedValue(
        Response.json(value)
      );

      const getToken = await loadAuth();

      await expect(getToken()).rejects.toThrow(
        "Invalid RentSyst token response"
      );
    }
  );

  it("rejects malformed JSON", async () => {
    mockFetch.mockResolvedValue(
      new Response("Invalid JSON")
    );

    const getToken = await loadAuth();

    await expect(
      getToken()
    ).rejects.toBeInstanceOf(SyntaxError);
  });
});

// ========================================
// TOKEN CACHING
// ========================================

describe("RentSyst token caching", () => {
  it("reuses a cached token", async () => {
    mockFetch.mockResolvedValue(
      tokenResponse()
    );

    const getToken = await loadAuth();

    const first = await getToken();
    const second = await getToken();
    const third = await getToken();

    expect(first).toBe(second);
    expect(second).toBe(third);

    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("reuses a token before its expiration buffer", async () => {
    mockFetch.mockResolvedValue(
      tokenResponse("first-token", 3600)
    );

    const getToken = await loadAuth();

    await getToken();

    await vi.advanceTimersByTimeAsync(
      3539 * 1000
    );

    await expect(getToken()).resolves.toBe(
      "first-token"
    );

    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("refreshes the token when its cache expires", async () => {
    mockFetch
      .mockResolvedValueOnce(
        tokenResponse("first-token", 3600)
      )
      .mockResolvedValueOnce(
        tokenResponse("second-token", 3600)
      );

    const getToken = await loadAuth();

    await expect(getToken()).resolves.toBe(
      "first-token"
    );

    await vi.advanceTimersByTimeAsync(
      3540 * 1000
    );

    await expect(getToken()).resolves.toBe(
      "second-token"
    );

    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("supports short-lived tokens", async () => {
    mockFetch
      .mockResolvedValueOnce(
        tokenResponse("short-token", 30)
      )
      .mockResolvedValueOnce(
        tokenResponse("new-token", 30)
      );

    const getToken = await loadAuth();

    await getToken();

    await vi.advanceTimersByTimeAsync(26_000);

    await expect(getToken()).resolves.toBe(
      "short-token"
    );

    expect(mockFetch).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1000);

    await expect(getToken()).resolves.toBe(
      "new-token"
    );

    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("accounts for authentication request duration", async () => {
    mockFetch.mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          setTimeout(() => {
            resolve(
              tokenResponse("first-token", 30)
            );
          }, 5000);
        })
    );

    mockFetch.mockResolvedValueOnce(
      tokenResponse("second-token", 30)
    );

    const getToken = await loadAuth();

    const pending = getToken();

    await vi.advanceTimersByTimeAsync(5000);

    await expect(pending).resolves.toBe(
      "first-token"
    );

    await vi.advanceTimersByTimeAsync(22_000);

    await expect(getToken()).resolves.toBe(
      "second-token"
    );

    expect(mockFetch).toHaveBeenCalledTimes(2);
  });
});

// ========================================
// CONCURRENT REQUESTS
// ========================================

describe("RentSyst concurrent authentication", () => {
  it("shares one authentication request", async () => {
    mockFetch.mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          setTimeout(() => {
            resolve(tokenResponse());
          }, 1000);
        })
    );

    const getToken = await loadAuth();

    const requests = [
      getToken(),
      getToken(),
      getToken(),
      getToken(),
      getToken(),
    ];

    expect(mockFetch).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1000);

    const tokens = await Promise.all(requests);

    expect(tokens).toEqual(
      Array(5).fill("mock-access-token")
    );

    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("shares authentication failures", async () => {
    mockFetch.mockRejectedValueOnce(
      new Error("Network failure")
    );

    const getToken = await loadAuth();

    const results = await Promise.allSettled([
      getToken(),
      getToken(),
      getToken(),
    ]);

    expect(
      results.every(
        (result) => result.status === "rejected"
      )
    ).toBe(true);

    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
});

// ========================================
// RATE LIMITING
// ========================================

describe("RentSyst authentication rate limiting", () => {
  it("blocks requests during Retry-After cooldown", async () => {
    mockFetch.mockResolvedValueOnce(
      new Response(null, {
        status: 429,
        headers: {
          "Retry-After": "30",
        },
      })
    );

    const getToken = await loadAuth();

    await expect(getToken()).rejects.toThrow(
      "RentSyst authentication rate limit reached (429)"
    );

    await expect(getToken()).rejects.toThrow(
      "RentSyst authentication is temporarily rate-limited"
    );

    await vi.advanceTimersByTimeAsync(29_000);

    await expect(getToken()).rejects.toThrow(
      "RentSyst authentication is temporarily rate-limited"
    );

    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("allows authentication after cooldown", async () => {
    mockFetch
      .mockResolvedValueOnce(
        new Response(null, {
          status: 429,
          headers: {
            "Retry-After": "30",
          },
        })
      )
      .mockResolvedValueOnce(
        tokenResponse("recovered-token")
      );

    const getToken = await loadAuth();

    await expect(getToken()).rejects.toThrow();

    await vi.advanceTimersByTimeAsync(30_000);

    await expect(getToken()).resolves.toBe(
      "recovered-token"
    );

    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("uses a default cooldown without Retry-After", async () => {
    mockFetch
      .mockResolvedValueOnce(
        new Response(null, {
          status: 429,
        })
      )
      .mockResolvedValueOnce(
        tokenResponse()
      );

    const getToken = await loadAuth();

    await expect(getToken()).rejects.toThrow();

    await vi.advanceTimersByTimeAsync(59_000);

    await expect(getToken()).rejects.toThrow(
      "RentSyst authentication is temporarily rate-limited"
    );

    expect(mockFetch).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1000);

    await expect(getToken()).resolves.toBe(
      "mock-access-token"
    );

    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("supports HTTP-date Retry-After headers", async () => {
    const retryDate = new Date(
      Date.now() + 30_000
    ).toUTCString();

    mockFetch
      .mockResolvedValueOnce(
        new Response(null, {
          status: 429,
          headers: {
            "Retry-After": retryDate,
          },
        })
      )
      .mockResolvedValueOnce(
        tokenResponse()
      );

    const getToken = await loadAuth();

    await expect(getToken()).rejects.toThrow();

    await vi.advanceTimersByTimeAsync(29_000);

    await expect(getToken()).rejects.toThrow(
      "RentSyst authentication is temporarily rate-limited"
    );

    await vi.advanceTimersByTimeAsync(1000);

    await expect(getToken()).resolves.toBe(
      "mock-access-token"
    );

    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("handles invalid Retry-After headers", async () => {
    mockFetch
      .mockResolvedValueOnce(
        new Response(null, {
          status: 429,
          headers: {
            "Retry-After": "invalid",
          },
        })
      )
      .mockResolvedValueOnce(
        tokenResponse()
      );

    const getToken = await loadAuth();

    await expect(getToken()).rejects.toThrow();

    await vi.advanceTimersByTimeAsync(59_000);

    await expect(getToken()).rejects.toThrow(
      "RentSyst authentication is temporarily rate-limited"
    );

    await vi.advanceTimersByTimeAsync(1000);

    await expect(getToken()).resolves.toBe(
      "mock-access-token"
    );

    expect(mockFetch).toHaveBeenCalledTimes(2);
  });
});

// ========================================
// HTTP ERRORS AND RECOVERY
// ========================================

describe("RentSyst authentication errors", () => {
  it.each([400, 401, 403, 500, 503])(
    "handles HTTP %i",
    async (status) => {
      mockFetch.mockResolvedValue(
        new Response(null, { status })
      );

      const getToken = await loadAuth();

      await expect(getToken()).rejects.toThrow(
        `RentSyst authentication failed: ${status}`
      );
    }
  );

  it("propagates network errors", async () => {
    mockFetch.mockRejectedValue(
      new Error("Network failure")
    );

    const getToken = await loadAuth();

    await expect(getToken()).rejects.toThrow(
      "Network failure"
    );
  });

  it("recovers after failed authentication", async () => {
    mockFetch
      .mockRejectedValueOnce(
        new Error("Network failure")
      )
      .mockResolvedValueOnce(
        tokenResponse("recovered-token")
      );

    const getToken = await loadAuth();

    await expect(getToken()).rejects.toThrow(
      "Network failure"
    );

    await expect(getToken()).resolves.toBe(
      "recovered-token"
    );

    expect(mockFetch).toHaveBeenCalledTimes(2);
  });
});

// ========================================
// AUTHENTICATION TIMEOUTS
// ========================================

describe("RentSyst authentication timeouts", () => {
  it("aborts authentication after 15 seconds", async () => {
    mockFetch.mockImplementation(
      (_input, options) =>
        new Promise<Response>(
          (_resolve, reject) => {
            options?.signal?.addEventListener(
              "abort",
              () => {
                reject(
                  new Error("Request aborted")
                );
              },
              { once: true }
            );
          }
        )
    );

    const getToken = await loadAuth();

    const pending = getToken();

    const assertion = expect(
      pending
    ).rejects.toThrow(
      "RentSyst authentication timed out"
    );

    await vi.advanceTimersByTimeAsync(15_000);

    await assertion;

    expect(
      mockFetch.mock.calls[0][1]?.signal?.aborted
    ).toBe(true);

    expect(vi.getTimerCount()).toBe(0);
  });

  it("clears the timeout after success", async () => {
    mockFetch.mockResolvedValue(
      tokenResponse()
    );

    const getToken = await loadAuth();

    await getToken();

    expect(vi.getTimerCount()).toBe(0);
  });

  it("clears the timeout after failure", async () => {
    mockFetch.mockRejectedValue(
      new Error("Network failure")
    );

    const getToken = await loadAuth();

    await expect(getToken()).rejects.toThrow();

    expect(vi.getTimerCount()).toBe(0);
  });
});
