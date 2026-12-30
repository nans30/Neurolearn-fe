"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { WorkspaceKnowledgeView } from "@/features/knowledge/components/workspace-knowledge-view";
import { workspaceService } from "@/services/workspace.service";
import { useAuthStore } from "@/stores/auth-store";

export default function WorkspaceKnowledgePage() {
  const params = useParams<{ workspaceId: string }>();
  const workspaceId = params.workspaceId;
  const setActiveWorkspaceId = useAuthStore((s) => s.setActiveWorkspaceId);

  useEffect(() => {
    setActiveWorkspaceId(workspaceId);
  }, [workspaceId, setActiveWorkspaceId]);

  const wsQuery = useQuery({
    queryKey: ["workspaces", workspaceId],
    queryFn: () => workspaceService.getById(workspaceId),
  });

  if (wsQuery.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const ws = wsQuery.data;

  return (
    <div className="space-y-4">
      <Link
        href={`/workspaces/${workspaceId}`}
        className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Workspace Settings
      </Link>
      <WorkspaceKnowledgeView
        workspaceId={workspaceId}
        workspaceName={ws?.name}
        canEdit={
          ws
            ? ws.current_user_role === "owner" ||
              ws.current_user_role === "editor"
            : true
        }
      />
    </div>
  );
}
