import { getRentSystToken } from "./rentsystAuth";

const RENT_SYST_BASE_URL = "https://api.rentsyst.com";
const DEFAULT_TIMEOUT_MS = 15_000;

type RentSystApiVersion = "v1" | "v2";

type RentSystRequestOptions = {
  version: RentSystApiVersion;
  path: string;
  method?: "GET" | "POST";

  query?: Record<
    string,
    string | number | boolean | undefined
  >;

  body?: Record<string, unknown> | FormData;

  timeoutMs?: number;
};

// ========================================
// CUSTOM API ERROR
// ========================================

export class RentSystApiError extends Error {
  readonly status: number;
  readonly retryAfter: string | null;

  constructor(
    message: string,
    status: number,
    retryAfter: string | null = null
  ) {
    super(message);

    this.name = "RentSystApiError";
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

// ========================================
// URL BUILDER
// ========================================

function buildRentSystUrl(
  options: RentSystRequestOptions
): URL {
  const path = options.path.replace(/^\/+/, "");

  const url = new URL(
    `${RENT_SYST_BASE_URL}/${options.version}/${path}`
  );

  if (
    url.origin !== RENT_SYST_BASE_URL ||
    !url.pathname.startsWith(`/${options.version}/`) ||
    url.hash ||
    url.search
  ) {
    throw new Error("Invalid RentSyst API path");
  }

  if (options.query) {
    for (const [key, value] of Object.entries(
      options.query
    )) {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url;
}

// ========================================
// GENERIC API REQUEST
// ========================================

export async function rentSystRequest(
  options: RentSystRequestOptions
): Promise<unknown> {
  const method = options.method ?? "GET";
  const timeoutMs =
    options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  if (
    !Number.isSafeInteger(timeoutMs) ||
    timeoutMs <= 0 ||
    timeoutMs > 60_000
  ) {
    throw new Error("Invalid request timeout");
  }

  if (method === "GET" && options.body !== undefined) {
    throw new Error("GET requests cannot contain a body");
  }

  const url = buildRentSystUrl(options);
  const token = await getRentSystToken();

  const headers = new Headers({
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
  });

  let body: RequestInit["body"];

  if (options.body instanceof FormData) {
    body = options.body;
  } else if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(options.body);
  }

  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(url, {
      method,
      headers,
      body,
      signal: controller.signal,
      redirect: "error",
    });

    if (!response.ok) {
      throw new RentSystApiError(
        `RentSyst request failed: ${response.status}`,
        response.status,
        response.headers.get("Retry-After")
      );
    }

    const data: unknown = await response.json();

    return data;
  } catch (error) {
    if (controller.signal.aborted) {
        throw new Error("RentSyst request timed out", {
            cause: error,
        });
    }

    throw error;
    } finally {
        clearTimeout(timeout);
    }
}
