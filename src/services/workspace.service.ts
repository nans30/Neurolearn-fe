import { apiRequest } from "@/lib/api-client";
import type { PaginatedResponse } from "@/types/api";
import type {
  AssignableWorkspaceRole,
  Workspace,
  WorkspaceActivity,
  WorkspaceCategory,
  WorkspaceCreatePayload,
  WorkspaceMember,
  WorkspaceMemberAddPayload,
  WorkspaceUpdatePayload,
} from "@/types/workspace";

export interface ListWorkspacesParams {
  category?: WorkspaceCategory | "";
  search?: string;
  includeArchived?: boolean;
  page?: number;
  pageSize?: number;
}

export const workspaceService = {
  list: (params: ListWorkspacesParams = {}): Promise<PaginatedResponse<Workspace>> => {
    const query = new URLSearchParams();
    if (params.category) query.set("category", params.category);
    if (params.search?.trim()) query.set("search", params.search.trim());
    if (params.includeArchived) query.set("include_archived", "true");
    if (params.page) query.set("page", String(params.page));
    if (params.pageSize) query.set("page_size", String(params.pageSize));
    const qs = query.toString();
    return apiRequest<PaginatedResponse<Workspace>>(
      `/workspaces${qs ? `?${qs}` : ""}`,
      { cache: "no-store" },
    );
  },

  getById: (workspaceId: string): Promise<Workspace> =>
    apiRequest<Workspace>(`/workspaces/${workspaceId}`, { cache: "no-store" }),

  create: (payload: WorkspaceCreatePayload): Promise<Workspace> =>
    apiRequest<Workspace>("/workspaces", {
      method: "POST",
      body: payload,
    }),

  update: (
    workspaceId: string,
    payload: WorkspaceUpdatePayload,
  ): Promise<Workspace> =>
    apiRequest<Workspace>(`/workspaces/${workspaceId}`, {
      method: "PATCH",
      body: payload,
    }),

  delete: (workspaceId: string): Promise<void> =>
    apiRequest<void>(`/workspaces/${workspaceId}`, {
      method: "DELETE",
    }),

  listMembers: (workspaceId: string): Promise<WorkspaceMember[]> =>
    apiRequest<WorkspaceMember[]>(`/workspaces/${workspaceId}/members`, {
      cache: "no-store",
    }),

  addMember: (
    workspaceId: string,
    payload: WorkspaceMemberAddPayload,
  ): Promise<WorkspaceMember> =>
    apiRequest<WorkspaceMember>(`/workspaces/${workspaceId}/members`, {
      method: "POST",
      body: payload,
    }),

  updateMemberRole: (
    workspaceId: string,
    memberUserId: string,
    role: AssignableWorkspaceRole,
  ): Promise<WorkspaceMember> =>
    apiRequest<WorkspaceMember>(
      `/workspaces/${workspaceId}/members/${memberUserId}`,
      {
        method: "PATCH",
        body: { role },
      },
    ),

  removeMember: (workspaceId: string, memberUserId: string): Promise<void> =>
    apiRequest<void>(`/workspaces/${workspaceId}/members/${memberUserId}`, {
      method: "DELETE",
    }),

  listActivities: (
    workspaceId: string,
    page = 1,
    pageSize = 20,
  ): Promise<PaginatedResponse<WorkspaceActivity>> =>
    apiRequest<PaginatedResponse<WorkspaceActivity>>(
      `/workspaces/${workspaceId}/activities?page=${page}&page_size=${pageSize}`,
      { cache: "no-store" },
    ),
};
