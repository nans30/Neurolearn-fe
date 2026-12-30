"use client";

import { BookOpenCheck, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PRIMARY_NAV_ITEMS } from "@/config/navigation";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui-store";

export function AppShell({ children }: { children: ReactNode }) {
  const { sidebarCollapsed, toggleSidebar } = useUiStore();

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside
        className={cn(
          "hidden border-r border-slate-200 bg-white transition-all duration-200 md:flex md:flex-col",
          sidebarCollapsed ? "w-20" : "w-64",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
              <BookOpenCheck className="h-4 w-4" />
            </div>
            {!sidebarCollapsed && (
              <div className="truncate">
                <p className="text-sm font-semibold leading-none text-slate-900">
                  Neuro Learn AI
                </p>
                <p className="mt-1 text-xs text-slate-500">Phase 0 Foundation</p>
              </div>
            )}
          </div>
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

        <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Platform roadmap">
          {PRIMARY_NAV_ITEMS.map((item) => (
            <div
              key={item.id}
              className={cn(
                "flex items-center justify-between rounded-lg px-3 py-2 text-sm",
                item.active
                  ? "bg-slate-900 font-medium text-white"
                  : "text-slate-500",
              )}
              title={`${item.label} (${item.phase})`}
            >
              <span className="truncate">{sidebarCollapsed ? item.label.slice(0, 2) : item.label}</span>
              {!sidebarCollapsed && (
                <span
                  className={cn(
                    "ml-2 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium",
                    item.active
                      ? "bg-white/15 text-slate-100"
                      : "bg-slate-100 text-slate-500",
                  )}
                >
                  {item.phase}
                </span>
              )}
            </div>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
          <div className="flex items-center gap-3">
            <h1 className="text-base font-semibold text-slate-900">
              System Foundation
            </h1>
            <Badge variant="info">Phase 0</Badge>
          </div>
          <p className="hidden text-xs text-slate-500 sm:block">
            Knowledge-first · Learning-first · Adaptive-first
          </p>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
