"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  FolderKanban,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ApiClientError } from "@/lib/api-client";
import { workspaceService } from "@/services/workspace.service";
import { useAuthStore } from "@/stores/auth-store";
import {
  WORKSPACE_CATEGORIES,
  WORKSPACE_COLORS,
  type WorkspaceCategory,
  type WorkspaceColor,
} from "@/types/workspace";

const createWorkspaceSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters.").max(120),
  description: z.string().max(1000).optional(),
  category: z.enum([
    "general",
    "computer_science",
    "mathematics",
    "science",
    "medicine",
    "engineering",
    "business",
    "language",
    "exam_prep",
    "research",
  ]),
  color: z.enum(["slate", "blue", "emerald", "amber", "rose", "indigo", "teal"]),
});

type CreateWorkspaceValues = z.infer<typeof createWorkspaceSchema>;

function colorDot(color: string): string {
  return (
    WORKSPACE_COLORS.find((c) => c.value === color)?.dotClass ?? "bg-slate-600"
  );
}

function categoryLabel(category: string): string {
  return (
    WORKSPACE_CATEGORIES.find((c) => c.value === category)?.label ?? category
  );
}

export default function WorkspacesPage() {
  const queryClient = useQueryClient();
  const setActiveWorkspaceId = useAuthStore((s) => s.setActiveWorkspaceId);

  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<WorkspaceCategory | "">("");

  const form = useForm<CreateWorkspaceValues>({
    resolver: zodResolver(createWorkspaceSchema),
    defaultValues: {
      name: "",
      description: "",
      category: "general",
      color: "blue",
    },
  });

  const listQuery = useQuery({
    queryKey: ["workspaces", { search, category }],
    queryFn: () =>
      workspaceService.list({
        search,
        category,
        page: 1,
        pageSize: 50,
      }),
  });

  const createMutation = useMutation({
    mutationFn: workspaceService.create,
    onSuccess: (created) => {
      form.reset();
      setShowCreate(false);
      setActiveWorkspaceId(created.id);
      void queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: workspaceService.delete,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    },
  });

  const onCreateSubmit = form.handleSubmit((values) => {
    createMutation.mutate({
      name: values.name,
      description: values.description || null,
      category: values.category,
      color: values.color as WorkspaceColor,
    });
  });

  const createError =
    createMutation.error instanceof ApiClientError
      ? createMutation.error.message
      : createMutation.error?.message;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Workspaces
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Each workspace maintains an isolated knowledge context for your courses, exams, or research topics.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => setShowCreate((prev) => !prev)}
        >
          {showCreate ? (
            <>
              <X className="h-4 w-4" />
              Close Form
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              New Workspace
            </>
          )}
        </Button>
      </div>

      {showCreate && (
        <Card>
          <CardHeader>
            <CardTitle>Create a learning workspace</CardTitle>
            <CardDescription>
              Documents and AI conversations inside this workspace stay strictly isolated from your other workspaces.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onCreateSubmit} className="space-y-4" noValidate>
              {createError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                >
                  {createError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="ws-name">Workspace name</Label>
                  <Input
                    id="ws-name"
                    placeholder="e.g. Algorithms & Data Structures"
                    {...form.register("name")}
                  />
                  {form.formState.errors.name && (
                    <p className="text-xs text-red-600">
                      {form.formState.errors.name.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ws-category">Category</Label>
                  <Select id="ws-category" {...form.register("category")}>
                    {WORKSPACE_CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ws-color">Accent color</Label>
                  <Select id="ws-color" {...form.register("color")}>
                    {WORKSPACE_COLORS.map((col) => (
                      <option key={col.value} value={col.value}>
                        {col.label}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="ws-description">Description (optional)</Label>
                  <Textarea
                    id="ws-description"
                    placeholder="Define the subject, syllabus scope, or learning goals for this workspace..."
                    {...form.register("description")}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCreate(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Creating..." : "Create Workspace"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <Input
            aria-label="Search workspaces"
            placeholder="Search workspaces by name or description..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select
          aria-label="Filter by category"
          className="sm:w-56"
          value={category}
          onChange={(e) => setCategory(e.target.value as WorkspaceCategory | "")}
        >
          <option value="">All categories</option>
          {WORKSPACE_CATEGORIES.map((cat) => (
            <option key={cat.value} value={cat.value}>
              {cat.label}
            </option>
          ))}
        </Select>
      </div>

      {listQuery.isPending ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((idx) => (
            <Card key={idx}>
              <CardContent className="space-y-3">
                <Skeleton className="h-5 w-1/2" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-1/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : listQuery.isError ? (
        <Card>
          <CardContent>
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              Failed to load workspaces: {listQuery.error.message}
            </div>
          </CardContent>
        </Card>
      ) : listQuery.data.items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <FolderKanban className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-900">
              No workspaces found
            </h2>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              {search || category
                ? "Try clearing your search or category filter."
                : "Create your first workspace to establish an isolated personal knowledge base."}
            </p>
            {!search && !category && (
              <Button
                type="button"
                className="mt-4"
                onClick={() => setShowCreate(true)}
              >
                <Plus className="h-4 w-4" />
                Create Workspace
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {listQuery.data.items.map((ws) => (
            <Card key={ws.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${colorDot(ws.color)}`}
                    />
                    <CardTitle className="truncate">{ws.name}</CardTitle>
                  </div>
                  <Badge variant="neutral">{ws.current_user_role}</Badge>
                </div>
                <CardDescription className="line-clamp-2">
                  {ws.description || "Independent knowledge context."}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex items-center justify-between gap-3 pt-4">
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <Badge variant="info">{categoryLabel(ws.category)}</Badge>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {ws.member_count}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {ws.current_user_role === "owner" && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${ws.name}`}
                      disabled={deleteMutation.isPending}
                      onClick={() => {
                        if (
                          window.confirm(
                            `Delete workspace "${ws.name}"? This hides it from active access.`,
                          )
                        ) {
                          deleteMutation.mutate(ws.id);
                        }
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-slate-500 hover:text-red-600" />
                    </Button>
                  )}
                  <Link
                    href={`/workspaces/${ws.id}`}
                    onClick={() => setActiveWorkspaceId(ws.id)}
                  >
                    <Button type="button" variant="outline" size="sm">
                      Open
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
