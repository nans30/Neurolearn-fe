"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  ArrowLeft,
  FileText,
  Network,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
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
  type AssignableWorkspaceRole,
  type WorkspaceCategory,
  type WorkspaceColor,
} from "@/types/workspace";

const updateSchema = z.object({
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

const addMemberSchema = z.object({
  email: z.string().email("Enter a valid member email."),
  role: z.enum(["editor", "viewer"]),
});

type UpdateFormValues = z.infer<typeof updateSchema>;
type AddMemberValues = z.infer<typeof addMemberSchema>;

export default function WorkspaceDetailPage() {
  const params = useParams<{ workspaceId: string }>();
  const workspaceId = params.workspaceId;
  const router = useRouter();
  const queryClient = useQueryClient();
  const setActiveWorkspaceId = useAuthStore((s) => s.setActiveWorkspaceId);

  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    setActiveWorkspaceId(workspaceId);
  }, [workspaceId, setActiveWorkspaceId]);

  const wsQuery = useQuery({
    queryKey: ["workspaces", workspaceId],
    queryFn: () => workspaceService.getById(workspaceId),
  });

  const membersQuery = useQuery({
    queryKey: ["workspaces", workspaceId, "members"],
    queryFn: () => workspaceService.listMembers(workspaceId),
    enabled: wsQuery.isSuccess,
  });

  const activitiesQuery = useQuery({
    queryKey: ["workspaces", workspaceId, "activities"],
    queryFn: () => workspaceService.listActivities(workspaceId),
    enabled: wsQuery.isSuccess,
  });

  const updateForm = useForm<UpdateFormValues>({
    resolver: zodResolver(updateSchema),
    defaultValues: {
      name: "",
      description: "",
      category: "general",
      color: "slate",
    },
  });

  const memberForm = useForm<AddMemberValues>({
    resolver: zodResolver(addMemberSchema),
    defaultValues: { email: "", role: "viewer" },
  });

  useEffect(() => {
    if (wsQuery.data) {
      updateForm.reset({
        name: wsQuery.data.name,
        description: wsQuery.data.description ?? "",
        category: wsQuery.data.category as WorkspaceCategory,
        color: wsQuery.data.color as WorkspaceColor,
      });
    }
  }, [wsQuery.data, updateForm]);

  const updateMutation = useMutation({
    mutationFn: (values: UpdateFormValues) =>
      workspaceService.update(workspaceId, {
        name: values.name,
        description: values.description || null,
        category: values.category,
        color: values.color,
      }),
    onSuccess: () => {
      setSavedNotice("Workspace settings saved.");
      void queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => workspaceService.delete(workspaceId),
    onSuccess: () => {
      setActiveWorkspaceId(null);
      void queryClient.invalidateQueries({ queryKey: ["workspaces"] });
      router.push("/workspaces");
    },
  });

  const addMemberMutation = useMutation({
    mutationFn: (values: AddMemberValues) =>
      workspaceService.addMember(workspaceId, values),
    onSuccess: () => {
      memberForm.reset({ email: "", role: "viewer" });
      void queryClient.invalidateQueries({
        queryKey: ["workspaces", workspaceId],
      });
    },
  });

  const roleMutation = useMutation({
    mutationFn: ({
      userId,
      role,
    }: {
      userId: string;
      role: AssignableWorkspaceRole;
    }) => workspaceService.updateMemberRole(workspaceId, userId, role),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["workspaces", workspaceId],
      });
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: (userId: string) =>
      workspaceService.removeMember(workspaceId, userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["workspaces", workspaceId],
      });
    },
  });

  if (wsQuery.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  if (wsQuery.isError) {
    return (
      <Card>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {wsQuery.error.message}
          </div>
          <Link href="/workspaces">
            <Button type="button" variant="outline">
              <ArrowLeft className="h-4 w-4" />
              Back to Workspaces
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const workspace = wsQuery.data;
  const canEdit =
    workspace.current_user_role === "owner" ||
    workspace.current_user_role === "editor";
  const isOwner = workspace.current_user_role === "owner";

  const addMemberError =
    addMemberMutation.error instanceof ApiClientError
      ? addMemberMutation.error.message
      : addMemberMutation.error?.message;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/workspaces"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Workspaces
          </Link>
          <div className="mt-1 flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              {workspace.name}
            </h1>
            <Badge variant="info">{workspace.current_user_role}</Badge>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Knowledge context slug: <code>{workspace.slug}</code>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href={`/workspaces/${workspace.id}/documents`}>
            <Button type="button">
              <FileText className="h-4 w-4" />
              Documents
            </Button>
          </Link>
          <Link href={`/workspaces/${workspace.id}/knowledge`}>
            <Button type="button" variant="outline">
              <Network className="h-4 w-4" />
              Knowledge Map
            </Button>
          </Link>
          {isOwner && (
            <Button
              type="button"
              variant="outline"
              disabled={deleteMutation.isPending}
              onClick={() => {
                if (
                  window.confirm(
                    `Delete workspace "${workspace.name}"? Members will lose access.`,
                  )
                ) {
                  deleteMutation.mutate();
                }
              }}
            >
              <Trash2 className="h-4 w-4 text-red-600" />
              Delete Workspace
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Workspace Settings</CardTitle>
            <CardDescription>
              Configure workspace metadata and category. Only owners and editors can save changes.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={updateForm.handleSubmit((values) => {
                setSavedNotice(null);
                updateMutation.mutate(values);
              })}
              className="space-y-4"
            >
              {savedNotice && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                  {savedNotice}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="edit-name">Workspace name</Label>
                  <Input
                    id="edit-name"
                    disabled={!canEdit}
                    {...updateForm.register("name")}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-category">Category</Label>
                  <Select
                    id="edit-category"
                    disabled={!canEdit}
                    {...updateForm.register("category")}
                  >
                    {WORKSPACE_CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-color">Color</Label>
                  <Select
                    id="edit-color"
                    disabled={!canEdit}
                    {...updateForm.register("color")}
                  >
                    {WORKSPACE_COLORS.map((col) => (
                      <option key={col.value} value={col.value}>
                        {col.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="edit-desc">Description</Label>
                  <Textarea
                    id="edit-desc"
                    disabled={!canEdit}
                    {...updateForm.register("description")}
                  />
                </div>
              </div>

              {canEdit && (
                <div className="flex justify-end">
                  <Button type="submit" disabled={updateMutation.isPending}>
                    {updateMutation.isPending ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              )}
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-slate-600" />
              <CardTitle>Activity History</CardTitle>
            </div>
            <CardDescription>Recent workspace audit trail.</CardDescription>
          </CardHeader>
          <CardContent>
            {activitiesQuery.isPending ? (
              <div className="space-y-2.5">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : (activitiesQuery.data?.items.length ?? 0) === 0 ? (
              <p className="text-sm text-slate-500">No recorded activities yet.</p>
            ) : (
              <ul className="space-y-3">
                {activitiesQuery.data?.items.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 text-xs"
                  >
                    <p className="font-medium text-slate-800">{item.summary}</p>
                    <p className="mt-1 text-slate-500">
                      {item.actor_name || "System"} ·{" "}
                      {new Date(item.created_at).toLocaleString()}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-slate-600" />
            <CardTitle>Workspace Members</CardTitle>
          </div>
          <CardDescription>
            Control who can view or edit resources in this workspace.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {isOwner && (
            <form
              onSubmit={memberForm.handleSubmit((values) =>
                addMemberMutation.mutate(values),
              )}
              className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-4 sm:flex-row sm:items-end"
            >
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="member-email">Add existing user by email</Label>
                <Input
                  id="member-email"
                  type="email"
                  placeholder="teammate@example.com"
                  {...memberForm.register("email")}
                />
              </div>
              <div className="space-y-1.5 sm:w-36">
                <Label htmlFor="member-role">Role</Label>
                <Select id="member-role" {...memberForm.register("role")}>
                  <option value="viewer">Viewer</option>
                  <option value="editor">Editor</option>
                </Select>
              </div>
              <Button type="submit" disabled={addMemberMutation.isPending}>
                <UserPlus className="h-4 w-4" />
                {addMemberMutation.isPending ? "Adding..." : "Add Member"}
              </Button>
            </form>
          )}

          {addMemberError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {addMemberError}
            </div>
          )}

          {membersQuery.isPending ? (
            <Skeleton className="h-16 w-full" />
          ) : (
            <div className="divide-y divide-slate-200 rounded-lg border border-slate-200">
              {(membersQuery.data ?? []).map((member) => (
                <div
                  key={member.id}
                  className="flex flex-col justify-between gap-3 p-3.5 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {member.full_name}
                    </p>
                    <p className="text-xs text-slate-500">{member.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {isOwner && member.role !== "owner" ? (
                      <>
                        <Select
                          aria-label={`Role for ${member.email}`}
                          className="h-8 w-28"
                          value={member.role}
                          onChange={(e) =>
                            roleMutation.mutate({
                              userId: member.user_id,
                              role: e.target.value as AssignableWorkspaceRole,
                            })
                          }
                        >
                          <option value="viewer">Viewer</option>
                          <option value="editor">Editor</option>
                        </Select>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Remove ${member.email}`}
                          onClick={() =>
                            removeMemberMutation.mutate(member.user_id)
                          }
                        >
                          <Trash2 className="h-4 w-4 text-slate-500 hover:text-red-600" />
                        </Button>
                      </>
                    ) : (
                      <Badge variant={member.role === "owner" ? "info" : "neutral"}>
                        {member.role}
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
