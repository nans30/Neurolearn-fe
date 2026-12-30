export interface ApiErrorDetail {
  code: string;
  message: string;
  details?: unknown;
}

export interface ApiErrorResponse {
  error: ApiErrorDetail;
  request_id: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface HealthResponse {
  status: "ok";
  service: string;
  version: string;
  environment: string;
  timestamp: string;
}

export interface DependencyStatus {
  status: "ok" | "error";
  latency_ms: number;
  error?: string | null;
  details: Record<string, unknown>;
}

export interface ReadinessResponse {
  status: "ready" | "degraded";
  service: string;
  version: string;
  timestamp: string;
  dependencies: Record<string, DependencyStatus>;
}
