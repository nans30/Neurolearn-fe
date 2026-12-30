import { apiRequest } from "@/lib/api-client";
import type { PaginatedResponse } from "@/types/api";
import type {
  BatchUploadResponse,
  DocumentDetail,
  DocumentItem,
  DocumentStatus,
} from "@/types/document";

export interface ListDocumentsParams {
  status?: DocumentStatus | "";
  search?: string;
  page?: number;
  pageSize?: number;
}

export const documentService = {
  list: (
    workspaceId: string,
    params: ListDocumentsParams = {},
  ): Promise<PaginatedResponse<DocumentItem>> => {
    const query = new URLSearchParams();
    if (params.status) query.set("status", params.status);
    if (params.search?.trim()) query.set("search", params.search.trim());
    if (params.page) query.set("page", String(params.page));
    if (params.pageSize) query.set("page_size", String(params.pageSize));
    const qs = query.toString();
    return apiRequest<PaginatedResponse<DocumentItem>>(
      `/workspaces/${workspaceId}/documents${qs ? `?${qs}` : ""}`,
      { cache: "no-store" },
    );
  },

  getDetail: (
    workspaceId: string,
    documentId: string,
  ): Promise<DocumentDetail> =>
    apiRequest<DocumentDetail>(
      `/workspaces/${workspaceId}/documents/${documentId}`,
      { cache: "no-store" },
    ),

  uploadFiles: (
    workspaceId: string,
    files: File[],
  ): Promise<BatchUploadResponse> => {
    const formData = new FormData();
    for (const file of files) {
      formData.append("files", file);
    }
    return apiRequest<BatchUploadResponse>(
      `/workspaces/${workspaceId}/documents/upload`,
      {
        method: "POST",
        body: formData,
      },
    );
  },

  ingestText: (
    workspaceId: string,
    payload: { title: string; content: string },
  ): Promise<DocumentItem> =>
    apiRequest<DocumentItem>(`/workspaces/${workspaceId}/documents/text`, {
      method: "POST",
      body: payload,
    }),

  ingestUrl: (
    workspaceId: string,
    payload: { url: string; title?: string },
  ): Promise<DocumentItem> =>
    apiRequest<DocumentItem>(`/workspaces/${workspaceId}/documents/url`, {
      method: "POST",
      body: payload,
    }),

  retry: (workspaceId: string, documentId: string): Promise<DocumentItem> =>
    apiRequest<DocumentItem>(
      `/workspaces/${workspaceId}/documents/${documentId}/retry`,
      { method: "POST" },
    ),

  delete: (workspaceId: string, documentId: string): Promise<void> =>
    apiRequest<void>(`/workspaces/${workspaceId}/documents/${documentId}`, {
      method: "DELETE",
    }),
};
