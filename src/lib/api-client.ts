import { env } from "@/lib/env";
import type { ApiErrorResponse } from "@/types/api";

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
}

function buildUrl(path: string): string {
  const base = env.NEXT_PUBLIC_API_BASE_URL.replace(/\/+$/, "");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${base}${cleanPath}`;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { body, headers, acceptedStatuses = [], ...rest } = options;

  const response = await fetch(buildUrl(path), {
    ...rest,
    headers: {
      Accept: "application/json",
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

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
