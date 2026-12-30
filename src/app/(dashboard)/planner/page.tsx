"use client";

import { useQuery } from "@tanstack/react-query";
import { FolderKanban } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkspacePlannerView } from "@/features/planner/components/workspace-planner-view";
import { workspaceService } from "@/services/workspace.service";
import { useAuthStore } from "@/stores/auth-store";

export default function PlannerPage() {
  const { activeWorkspaceId, setActiveWorkspaceId } = useAuthStore();
  const workspacesQuery = useQuery({
    queryKey: ["workspaces", "planner-picker"],
    queryFn: () => workspaceService.list({ page: 1, pageSize: 50 }),
  });

  const workspaces = workspacesQuery.data?.items ?? [];
  const selected =
    workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0] ?? null;

  useEffect(() => {
    if (!activeWorkspaceId && selected) setActiveWorkspaceId(selected.id);
  }, [activeWorkspaceId, selected, setActiveWorkspaceId]);

  if (workspacesQuery.isPending) {
    return <Skeleton className="h-64 w-full" />;
  }
  if (!selected) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center py-12 text-center">
          <FolderKanban className="h-8 w-8 text-slate-400" />
          <p className="mt-3 text-base font-semibold text-slate-900">
            Create a workspace to build a Study Plan
          </p>
          <Link href="/workspaces" className="mt-4">
            <Button type="button">Go to Workspaces</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <WorkspacePlannerView
      workspaceId={selected.id}
      workspaceName={selected.name}
    />
  );
}
