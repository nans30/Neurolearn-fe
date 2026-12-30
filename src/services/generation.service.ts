import { apiRequest } from "@/lib/api-client";
import type { PaginatedResponse } from "@/types/api";
import type { LearningMaterial, MaterialType } from "@/types/generation";

export const generationService = {
  generate: (
    workspaceId: string,
    payload: {
      material_type: MaterialType;
      title?: string;
      focus_topic?: string;
      item_count?: number;
    },
  ): Promise<LearningMaterial> =>
    apiRequest<LearningMaterial>(`/workspaces/${workspaceId}/generations`, {
      method: "POST",
      body: payload,
    }),

  listMaterials: (
    workspaceId: string,
    params: { materialType?: MaterialType | ""; search?: string } = {},
  ): Promise<PaginatedResponse<LearningMaterial>> => {
    const query = new URLSearchParams();
    if (params.materialType) query.set("material_type", params.materialType);
    if (params.search?.trim()) query.set("search", params.search.trim());
    const qs = query.toString();
    return apiRequest<PaginatedResponse<LearningMaterial>>(
      `/workspaces/${workspaceId}/generations/materials${qs ? `?${qs}` : ""}`,
      { cache: "no-store" },
    );
  },

  updateMaterial: (
    workspaceId: string,
    materialId: string,
    payload: { title?: string; content_markdown?: string },
  ): Promise<LearningMaterial> =>
    apiRequest<LearningMaterial>(
      `/workspaces/${workspaceId}/generations/materials/${materialId}`,
      {
        method: "PATCH",
        body: payload,
      },
    ),

  deleteMaterial: (workspaceId: string, materialId: string): Promise<void> =>
    apiRequest<void>(
      `/workspaces/${workspaceId}/generations/materials/${materialId}`,
      { method: "DELETE" },
    ),
};
