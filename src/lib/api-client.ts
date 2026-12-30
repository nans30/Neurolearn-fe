import { env } from "@/lib/env";
import { useAuthStore } from "@/stores/auth-store";
import type { ApiErrorResponse } from "@/types/api";
import type { TokenPair } from "@/types/auth";

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId?: string;
  readonly details?: unknown;

  constructor(params: {
    status: number;
    code: string;
    message: string;
    requestId?: string;
    details?: unknown;
  }) {
    super(params.message);
    this.name = "ApiClientError";
    this.status = params.status;
    this.code = params.code;
    this.requestId = params.requestId;
    this.details = params.details;
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  /** Allow specific non-2xx statuses (e.g. 503 on readiness checks) to resolve with parsed JSON. */
  acceptedStatuses?: number[];
  /** Skip Authorization header and 401 refresh flow for public auth endpoints. */
  skipAuth?: boolean;
}

function buildUrl(path: string): string {
  const base = env.NEXT_PUBLIC_API_BASE_URL.replace(/\/+$/, "");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${base}${cleanPath}`;
}

let inflightRefresh: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (inflightRefresh) {
    return inflightRefresh;
  }

  const { refreshToken, setTokens, clearSession } = useAuthStore.getState();
  if (!refreshToken) {
    clearSession();
    return null;
  }

  inflightRefresh = (async () => {
    try {
      const response = await fetch(buildUrl("/auth/refresh"), {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });

      if (!response.ok) {
        clearSession();
        return null;
      }

      const tokens = (await response.json()) as TokenPair;
      setTokens(tokens);
      return tokens.access_token;
    } catch {
      clearSession();
      return null;
    } finally {
      inflightRefresh = null;
    }
  })();

  return inflightRefresh;
}

async function executeFetch(
  path: string,
  options: RequestOptions,
  tokenOverride?: string | null,
): Promise<Response> {
  const { body, headers, skipAuth = false, acceptedStatuses: _a, ...rest } = options;
  void _a;

  const accessToken =
    tokenOverride !== undefined
      ? tokenOverride
      : skipAuth
        ? null
        : useAuthStore.getState().accessToken;

  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  return fetch(buildUrl(path), {
    ...rest,
    headers: {
      Accept: "application/json",
      ...(body !== undefined && !isFormData
        ? { "Content-Type": "application/json" }
        : {}),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...headers,
    },
    body:
      body === undefined
        ? undefined
        : isFormData
          ? body
          : JSON.stringify(body),
  });
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { acceptedStatuses = [], skipAuth = false } = options;

  let response = await executeFetch(path, options);

  if (response.status === 401 && !skipAuth && useAuthStore.getState().refreshToken) {
    const freshToken = await refreshAccessToken();
    if (freshToken) {
      response = await executeFetch(path, options, freshToken);
    }
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const requestId = response.headers.get("X-Request-ID") ?? undefined;
  const contentType = response.headers.get("Content-Type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json() : null;

  if (response.ok || acceptedStatuses.includes(response.status)) {
    return payload as T;
  }

  const structured = payload as Partial<ApiErrorResponse> | null;
  throw new ApiClientError({
    status: response.status,
    code: structured?.error?.code ?? `HTTP_${response.status}`,
    message:
      structured?.error?.message ??
      `Request failed with status ${response.status}.`,
    requestId: structured?.request_id ?? requestId,
    details: structured?.error?.details,
  });
}
