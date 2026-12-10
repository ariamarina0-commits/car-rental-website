
const AUTH_URL =
  "https://api.rentsyst.com/v2/oauth2/token";

const AUTH_TIMEOUT_MS = 15_000;
const TOKEN_EXPIRY_BUFFER_MS = 60_000;
const DEFAULT_RETRY_AFTER_MS = 60_000;

type TokenResponse = {
  access_token: string;
  expires_in: number;
};

let cachedToken: string | null = null;
let tokenExpiresAt = 0;

let pendingToken: Promise<string> | null = null;
let retryAfterUntil = 0;

// ========================================
// TOKEN RESPONSE VALIDATION
// ========================================

function isTokenResponse(
  value: unknown
): value is TokenResponse {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    return false;
  }

  const data = value as Record<string, unknown>;

  return (
    typeof data.access_token === "string" &&
    data.access_token.trim().length > 0 &&
    !/\s/.test(data.access_token) &&
    typeof data.expires_in === "number" &&
    Number.isSafeInteger(data.expires_in) &&
    data.expires_in > 0 &&
    Number.isSafeInteger(data.expires_in * 1000)
  );
}

// ========================================
// RATE LIMIT HANDLING
// ========================================

function getRetryAfterMs(
  header: string | null
): number {
  if (!header || !header.trim()) {
    return DEFAULT_RETRY_AFTER_MS;
  }

  const value = header.trim();

  if (/^\d+$/.test(value)) {
    const seconds = Number(value);

    if (Number.isSafeInteger(seconds * 1000)) {
      return Math.max(1000, seconds * 1000);
    }

    return DEFAULT_RETRY_AFTER_MS;
  }

  const retryDate = Date.parse(value);

  if (Number.isFinite(retryDate)) {
    return Math.max(
      1000,
      retryDate - Date.now()
    );
  }

  return DEFAULT_RETRY_AFTER_MS;
}

// ========================================
// AUTHENTICATION REQUEST
// ========================================

async function requestRentSystToken(): Promise<string> {
  const clientId = process.env.RENTSYST_CLIENT_ID;
  const clientSecret = process.env.RENTSYST_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error(
      "RentSyst credentials are missing"
    );
  }

  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, AUTH_TIMEOUT_MS);

  const requestStartedAt = Date.now();

  try {
    const response = await fetch(AUTH_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "client_credentials",
        scope: "booking",
      }),
      signal: controller.signal,
      redirect: "error",
    });

    if (response.status === 429) {
      retryAfterUntil =
        Date.now() +
        getRetryAfterMs(
          response.headers.get("Retry-After")
        );

      throw new Error(
        "RentSyst authentication rate limit reached (429)"
      );
    }

    if (!response.ok) {
      throw new Error(
        `RentSyst authentication failed: ${response.status}`
      );
    }

    const data: unknown = await response.json();

    if (!isTokenResponse(data)) {
      throw new Error(
        "Invalid RentSyst token response"
      );
    }

    const expiresInMs = data.expires_in * 1000;

    const expiryBuffer = Math.min(
      TOKEN_EXPIRY_BUFFER_MS,
      Math.floor(expiresInMs * 0.1)
    );

    const expiresAt =
      requestStartedAt +
      expiresInMs -
      expiryBuffer;

    if (
      !Number.isSafeInteger(expiresAt) ||
      expiresAt <= Date.now()
    ) {
      throw new Error(
        "Invalid or expired RentSyst token"
      );
    }

    cachedToken = data.access_token;
    tokenExpiresAt = expiresAt;
    retryAfterUntil = 0;

    return cachedToken;
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error(
        "RentSyst authentication timed out",
        { cause: error }
      );
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

// ========================================
// PUBLIC TOKEN PROVIDER
// ========================================

export async function getRentSystToken(): Promise<string> {
  if (
    cachedToken &&
    Date.now() < tokenExpiresAt
  ) {
    return cachedToken;
  }

  if (pendingToken) {
    return pendingToken;
  }

  if (Date.now() < retryAfterUntil) {
    throw new Error(
      "RentSyst authentication is temporarily rate-limited"
    );
  }

  cachedToken = null;
  tokenExpiresAt = 0;

  pendingToken = requestRentSystToken();

  try {
    return await pendingToken;
  } finally {
    pendingToken = null;
  }
}
