const CONFIGURED_API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Session cookies are SameSite=Lax and ignore ports. If the storefront is opened
 * from a LAN address (e.g. http://192.168.1.43:3000) while the API is configured
 * as localhost, the browser treats API calls as cross-site and drops the login
 * cookie. Use the same host as the page (port 4000) so the session persists.
 */
function resolveApiBaseUrl(): string {
  if (typeof window === "undefined") return CONFIGURED_API_BASE_URL;
  try {
    const configured = new URL(CONFIGURED_API_BASE_URL);
    const pageHost = window.location.hostname;
    if (
      LOOPBACK_HOSTS.has(configured.hostname) &&
      !LOOPBACK_HOSTS.has(pageHost)
    ) {
      const port = configured.port || "4000";
      return `${configured.protocol}//${pageHost}:${port}`;
    }
  } catch {
    // fall through to configured value
  }
  return CONFIGURED_API_BASE_URL;
}

const API_BASE_URL = resolveApiBaseUrl();

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

type ApiFetchInit = RequestInit & {
  next?: {
    revalidate?: number | false;
    tags?: string[];
  };
};

export async function apiFetch<T>(
  path: string,
  init?: ApiFetchInit
): Promise<T> {
  const { next, cache, headers, ...rest } = init ?? {};

  // Public catalogue calls may pass `next.revalidate` / tags.
  // Private calls (cart, auth, checkout) keep cache: "no-store".
  const cacheOptions =
    cache !== undefined
      ? { cache }
      : next
        ? { next }
        : { cache: "no-store" as RequestCache };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    ...cacheOptions,
    headers: {
      "Content-Type": "application/json",
      ...(headers ?? {}),
    },
    credentials: "include",
  });

  const payload = (await response.json().catch(() => null)) as
    | { success: true; data: T }
    | { success: false; error: { code: string; message: string } }
    | null;

  if (!response.ok || !payload || payload.success === false) {
    throw new ApiClientError(
      payload && "error" in payload
        ? payload.error.message
        : "API request failed",
      response.status,
      payload && "error" in payload ? payload.error.code : undefined
    );
  }

  return payload.data;
}

export function getApiBaseUrl() {
  return API_BASE_URL;
}
