"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  BookOpenCheck,
  CalendarDays,
  ClipboardCheck,
  FileText,
  FlaskConical,
  FolderKanban,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  Network,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { PRIMARY_NAV_ITEMS } from "@/config/navigation";
import { cn } from "@/lib/utils";
import { authService } from "@/services/auth.service";
import { workspaceService } from "@/services/workspace.service";
import { useAuthStore } from "@/stores/auth-store";
import { useUiStore } from "@/stores/ui-store";

function navIcon(id: string) {
  switch (id) {
    case "dashboard":
      return <LayoutDashboard className="h-4 w-4 shrink-0" />;
    case "workspaces":
      return <FolderKanban className="h-4 w-4 shrink-0" />;
    case "documents":
      return <FileText className="h-4 w-4 shrink-0" />;
    case "knowledge":
      return <Network className="h-4 w-4 shrink-0" />;
    case "tutor":
      return <MessageSquareText className="h-4 w-4 shrink-0" />;
    case "materials":
      return <Sparkles className="h-4 w-4 shrink-0" />;
    case "flashcards":
      return <Layers className="h-4 w-4 shrink-0" />;
    case "quizzes":
      return <ClipboardCheck className="h-4 w-4 shrink-0" />;
    case "exams":
      return <GraduationCap className="h-4 w-4 shrink-0" />;
    case "adaptive":
      return <TrendingUp className="h-4 w-4 shrink-0" />;
    case "planner":
      return <CalendarDays className="h-4 w-4 shrink-0" />;
    case "notes":
      return <NotebookPen className="h-4 w-4 shrink-0" />;
    case "studio":
      return <FlaskConical className="h-4 w-4 shrink-0" />;
    case "analytics":
      return <BarChart3 className="h-4 w-4 shrink-0" />;
    case "admin":
      return <ShieldCheck className="h-4 w-4 shrink-0" />;
    case "settings":
      return <Settings className="h-4 w-4 shrink-0" />;
    default:
      return null;
  }
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { sidebarCollapsed, toggleSidebar } = useUiStore();
  const {
    user,
    accessToken,
    refreshToken,
    activeWorkspaceId,
    setActiveWorkspaceId,
    clearSession,
  } = useAuthStore();

  const workspacesQuery = useQuery({
    queryKey: ["workspaces", "switcher"],
    queryFn: () => workspaceService.list({ page: 1, pageSize: 50 }),
    enabled: Boolean(accessToken),
  });

  const handleLogout = async () => {
    try {
      if (refreshToken) {
        await authService.logout(refreshToken);
      }
    } finally {
      clearSession();
      queryClient.clear();
      router.push("/login");
    }
  };

  const handleWorkspaceSwitch = (nextId: string) => {
    if (!nextId) {
      setActiveWorkspaceId(null);
      router.push("/workspaces");
      return;
    }
    setActiveWorkspaceId(nextId);
    router.push(`/workspaces/${nextId}`);
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside
        className={cn(
          "hidden border-r border-slate-200 bg-white transition-all duration-200 md:flex md:flex-col",
          sidebarCollapsed ? "w-20" : "w-64",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
              <BookOpenCheck className="h-4 w-4" />
            </div>
            {!sidebarCollapsed && (
              <div className="truncate">
                <p className="text-sm font-semibold leading-none text-slate-900">
                  Neuro Learn AI
                </p>
                <p className="mt-1 text-xs text-slate-500">Adaptive Learning</p>
              </div>
            )}
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </Button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Primary navigation">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : Boolean(item.href && pathname.startsWith(item.href));

            if (item.enabled && item.href) {
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
                    isActive
                      ? "bg-slate-900 font-medium text-white"
                      : "text-slate-700 hover:bg-slate-100",
                  )}
                  title={item.label}
                >
                  {navIcon(item.id)}
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            }

            return (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-slate-400"
                title={`${item.label} (${item.phase ?? "Planned"})`}
              >
                <span className="truncate">
                  {sidebarCollapsed ? item.label.slice(0, 2) : item.label}
                </span>
                {!sidebarCollapsed && item.phase && (
                  <span className="ml-2 shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                    {item.phase}
                  </span>
                )}
              </div>
            );
          })}
        </nav>

        {!sidebarCollapsed && user && (
          <div className="border-t border-slate-200 p-3">
            <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-900">
                  {user.profile?.display_name || user.full_name}
                </p>
                <p className="truncate text-[11px] text-slate-500">{user.email}</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleLogout}
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="h-4 w-4 text-slate-600" />
              </Button>
            </div>
          </div>
        )}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="font-semibold text-slate-900 md:hidden">
              Neuro Learn AI
            </Link>
            {user && (
              <div className="flex items-center gap-2">
                <span className="hidden text-xs font-medium text-slate-500 sm:inline">
                  Workspace:
                </span>
                <Select
                  aria-label="Switch active workspace"
                  className="h-8 w-48 sm:w-56"
                  value={activeWorkspaceId ?? ""}
                  onChange={(e) => handleWorkspaceSwitch(e.target.value)}
                >
                  <option value="">All Workspaces</option>
                  {(workspacesQuery.data?.items ?? []).map((ws) => (
                    <option key={ws.id} value={ws.id}>
                      {ws.name}
                    </option>
                  ))}
                </Select>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <Badge variant="success">Phase 0–8 Complete</Badge>
            {user ? (
              <Button type="button" variant="outline" size="sm" onClick={handleLogout}>
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login">
                  <Button type="button" variant="outline" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link href="/register">
                  <Button type="button" size="sm">
                    Get started
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
