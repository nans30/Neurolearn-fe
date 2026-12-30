"use client";

import { useQuery } from "@tanstack/react-query";
import { FolderKanban } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkspaceKnowledgeView } from "@/features/knowledge/components/workspace-knowledge-view";
import { workspaceService } from "@/services/workspace.service";
import { useAuthStore } from "@/stores/auth-store";

export default function KnowledgeIndexPage() {
  const { activeWorkspaceId, setActiveWorkspaceId } = useAuthStore();

  const workspacesQuery = useQuery({
    queryKey: ["workspaces", "knowledge-picker"],
    queryFn: () => workspaceService.list({ page: 1, pageSize: 50 }),
  });

  const workspaces = workspacesQuery.data?.items ?? [];
  const selectedWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0] ?? null;

  useEffect(() => {
    if (!activeWorkspaceId && selectedWorkspace) {
      setActiveWorkspaceId(selectedWorkspace.id);
    }
  }, [activeWorkspaceId, selectedWorkspace, setActiveWorkspaceId]);

  if (workspacesQuery.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!selectedWorkspace) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <FolderKanban className="h-8 w-8 text-slate-400" />
          <h1 className="mt-3 text-base font-semibold text-slate-900">
            Create a workspace to explore your Knowledge Map
          </h1>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            Knowledge indexing and semantic retrieval are strictly scoped per workspace.
          </p>
          <Link href="/workspaces" className="mt-4">
            <Button type="button">Go to Workspaces</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <WorkspaceKnowledgeView
      workspaceId={selectedWorkspace.id}
      workspaceName={selectedWorkspace.name}
      canEdit={
        selectedWorkspace.current_user_role === "owner" ||
        selectedWorkspace.current_user_role === "editor"
      }
    />
  );
}
