import { apiRequest } from "@/lib/api-client";
import type {
  KnowledgeGraph,
  KnowledgeOverview,
  KnowledgeSearchResponse,
  ReindexResponse,
  SearchMode,
} from "@/types/knowledge";

export const knowledgeService = {
  getOverview: (workspaceId: string): Promise<KnowledgeOverview> =>
    apiRequest<KnowledgeOverview>(`/workspaces/${workspaceId}/knowledge/overview`, {
      cache: "no-store",
    }),

  getGraph: (workspaceId: string): Promise<KnowledgeGraph> =>
    apiRequest<KnowledgeGraph>(`/workspaces/${workspaceId}/knowledge/graph`, {
      cache: "no-store",
    }),

  search: (
    workspaceId: string,
    payload: { query: string; mode: SearchMode; top_k?: number },
  ): Promise<KnowledgeSearchResponse> =>
    apiRequest<KnowledgeSearchResponse>(
      `/workspaces/${workspaceId}/knowledge/search`,
      {
        method: "POST",
        body: payload,
      },
    ),

  reindex: (workspaceId: string): Promise<ReindexResponse> =>
    apiRequest<ReindexResponse>(
      `/workspaces/${workspaceId}/knowledge/reindex`,
      { method: "POST" },
    ),
};
