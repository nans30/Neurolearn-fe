import { apiRequest } from "@/lib/api-client";
import type { HealthResponse, ReadinessResponse } from "@/types/api";

export const healthService = {
  getLiveness: (): Promise<HealthResponse> =>
    apiRequest<HealthResponse>("/health", { cache: "no-store" }),

  getReadiness: (): Promise<ReadinessResponse> =>
    apiRequest<ReadinessResponse>("/health/ready", {
      cache: "no-store",
      acceptedStatuses: [503],
    }),
};
