"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowRight, FolderKanban, Settings, ShieldCheck } from "lucide-react";
import Link from "next/link";

import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SystemStatusPanel } from "@/features/system/components/system-status-panel";
import { workspaceService } from "@/services/workspace.service";
import { useAuthStore } from "@/stores/auth-store";

export default function HomePage() {
  const { user, accessToken, hydrated } = useAuthStore();

  const workspacesQuery = useQuery({
    queryKey: ["workspaces", "dashboard-preview"],
    queryFn: () => workspaceService.list({ page: 1, pageSize: 4 }),
    enabled: hydrated && Boolean(accessToken),
  });

  return (
    <AppShell>
      <div className="space-y-8">
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <CardTitle className="text-lg">
                    {user
                      ? `Welcome back, ${user.profile?.display_name || user.full_name}`
                      : "Neuro Learn AI"}
                  </CardTitle>
                  <Badge variant="success">
                    <ShieldCheck className="h-3 w-3" />
                    Phase 1 Active
                  </Badge>
                </div>
                <CardDescription className="mt-1">
                  {user
                    ? "Manage your isolated learning workspaces, learning preferences, and study profile."
                    : "Sign in or create an account to build private learning workspaces."}
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                {user ? (
                  <>
                    <Link href="/workspaces">
                      <Button type="button">
                        <FolderKanban className="h-4 w-4" />
                        Open Workspaces
                      </Button>
                    </Link>
                    <Link href="/settings">
                      <Button type="button" variant="outline">
                        <Settings className="h-4 w-4" />
                        Settings
                      </Button>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link href="/login">
                      <Button type="button" variant="outline">
                        Sign in
                      </Button>
                    </Link>
                    <Link href="/register">
                      <Button type="button">
                        Create account
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </CardHeader>
          {user && (
            <CardContent>
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-700">
                  Your Workspaces ({workspacesQuery.data?.total ?? 0})
                </p>
                <Link
                  href="/workspaces"
                  className="text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  View all
                </Link>
              </div>
              {workspacesQuery.data && workspacesQuery.data.items.length > 0 ? (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {workspacesQuery.data.items.map((ws) => (
                    <Link
                      key={ws.id}
                      href={`/workspaces/${ws.id}`}
                      className="rounded-lg border border-slate-200 p-3 transition-colors hover:border-slate-300 hover:bg-slate-50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {ws.name}
                        </p>
                        <Badge variant="neutral">{ws.current_user_role}</Badge>
                      </div>
                      <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                        {ws.description || "Independent knowledge context"}
                      </p>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-sm text-slate-500">
                  No workspaces yet. Create your first workspace to organize upcoming documents and study sessions.
                </p>
              )}
            </CardContent>
          )}
        </Card>

        <SystemStatusPanel />
      </div>
    </AppShell>
  );
}
