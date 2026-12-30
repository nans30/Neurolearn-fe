"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  Edit3,
  Save,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";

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
import { generationService } from "@/services/generation.service";
import {
  MATERIAL_TYPES,
  type LearningMaterial,
  type MaterialType,
} from "@/types/generation";

export function WorkspaceMaterialsView({
  workspaceId,
  workspaceName,
  canEdit = true,
}: {
  workspaceId: string;
  workspaceName?: string;
  canEdit?: boolean;
}) {
  const queryClient = useQueryClient();

  const [materialType, setMaterialType] = useState<MaterialType>("summary");
  const [focusTopic, setFocusTopic] = useState("");
  const [itemCount, setItemCount] = useState(6);
  const [filterType, setFilterType] = useState<MaterialType | "">("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editMarkdown, setEditMarkdown] = useState("");

  const listQuery = useQuery({
    queryKey: ["materials", workspaceId, filterType],
    queryFn: () =>
      generationService.listMaterials(workspaceId, {
        materialType: filterType,
      }),
  });

  const generateMutation = useMutation({
    mutationFn: () =>
      generationService.generate(workspaceId, {
        material_type: materialType,
        focus_topic: focusTopic.trim() || undefined,
        item_count: itemCount,
      }),
    onSuccess: (created) => {
      setFocusTopic("");
      setSelectedId(created.id);
      setEditing(false);
      void queryClient.invalidateQueries({ queryKey: ["materials", workspaceId] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, title, content_markdown }: { id: string; title: string; content_markdown: string }) =>
      generationService.updateMaterial(workspaceId, id, {
        title,
        content_markdown,
      }),
    onSuccess: () => {
      setEditing(false);
      void queryClient.invalidateQueries({ queryKey: ["materials", workspaceId] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => generationService.deleteMaterial(workspaceId, id),
    onSuccess: (_, id) => {
      if (selectedId === id) setSelectedId(null);
      void queryClient.invalidateQueries({ queryKey: ["materials", workspaceId] });
    },
  });

  const items = listQuery.data?.items ?? [];
  const activeMaterial: LearningMaterial | null =
    items.find((m) => m.id === selectedId) ?? items[0] ?? null;

  const genError =
    generateMutation.error instanceof ApiClientError
      ? generateMutation.error.message
      : generateMutation.error?.message;

  const startEditing = (mat: LearningMaterial) => {
    setEditTitle(mat.title);
    setEditMarkdown(mat.content_markdown);
    setEditing(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          AI Learning Materials {workspaceName ? `— ${workspaceName}` : ""}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Generate editable summaries, detailed notes, study guides, flashcards, and quiz drafts directly from your workspace sources.
        </p>
      </div>

      {canEdit && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-slate-600" />
              <CardTitle>Generate Study Material</CardTitle>
            </div>
            <CardDescription>
              Retains source document references, citations, and knowledge context version.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {genError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {genError}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                generateMutation.mutate();
              }}
              className="grid gap-4 sm:grid-cols-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="gen-type">Material type</Label>
                <Select
                  id="gen-type"
                  value={materialType}
                  onChange={(e) => setMaterialType(e.target.value as MaterialType)}
                >
                  {MATERIAL_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="gen-focus">Focus topic (optional)</Label>
                <Input
                  id="gen-focus"
                  placeholder="e.g. Graph Traversal, Big-O Complexity"
                  value={focusTopic}
                  onChange={(e) => setFocusTopic(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="gen-count">Items (cards/quiz)</Label>
                <Input
                  id="gen-count"
                  type="number"
                  min={2}
                  max={20}
                  value={itemCount}
                  onChange={(e) => setItemCount(Number(e.target.value) || 6)}
                />
              </div>
              <div className="flex justify-end sm:col-span-4">
                <Button type="submit" disabled={generateMutation.isPending}>
                  <Sparkles className="h-4 w-4" />
                  {generateMutation.isPending ? "Generating..." : "Generate Material"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm">Library ({items.length})</CardTitle>
              <Select
                aria-label="Filter material type"
                className="h-8 w-36 text-xs"
                value={filterType}
                onChange={(e) => setFilterType(e.target.value as MaterialType | "")}
              >
                <option value="">All types</option>
                {MATERIAL_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {listQuery.isPending ? (
              <div className="space-y-2">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : items.length === 0 ? (
              <p className="text-xs text-slate-500">
                No generated materials yet. Generate a summary, flashcards, or quiz above.
              </p>
            ) : (
              items.map((mat) => (
                <button
                  key={mat.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(mat.id);
                    setEditing(false);
                  }}
                  className={`w-full rounded-lg border p-3 text-left transition-colors ${
                    activeMaterial?.id === mat.id
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  <p className="truncate text-sm font-medium">{mat.title}</p>
                  <p
                    className={`mt-1 text-[11px] ${
                      activeMaterial?.id === mat.id ? "text-slate-300" : "text-slate-500"
                    }`}
                  >
                    {mat.material_type} · Context v{mat.knowledge_context_version}
                  </p>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <CardTitle>
                  {activeMaterial ? activeMaterial.title : "Material Viewer"}
                </CardTitle>
                {activeMaterial && (
                  <CardDescription>
                    Type: {activeMaterial.material_type} · Context v
                    {activeMaterial.knowledge_context_version} ·{" "}
                    {activeMaterial.source_document_ids.length} source document(s)
                  </CardDescription>
                )}
              </div>
              {activeMaterial && canEdit && (
                <div className="flex items-center gap-1.5">
                  {editing ? (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        disabled={updateMutation.isPending}
                        onClick={() =>
                          updateMutation.mutate({
                            id: activeMaterial.id,
                            title: editTitle,
                            content_markdown: editMarkdown,
                          })
                        }
                      >
                        <Save className="h-3.5 w-3.5" />
                        Save
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setEditing(false)}
                      >
                        <X className="h-3.5 w-3.5" />
                        Cancel
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => startEditing(activeMaterial)}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Delete material"
                        onClick={() => {
                          if (window.confirm(`Delete "${activeMaterial.title}"?`)) {
                            deleteMutation.mutate(activeMaterial.id);
                          }
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-slate-500 hover:text-red-600" />
                      </Button>
                    </>
                  )}
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {!activeMaterial ? (
              <div className="flex flex-col items-center justify-center py-14 text-center">
                <BookOpen className="h-7 w-7 text-slate-400" />
                <p className="mt-2 text-sm text-slate-500">
                  Select or generate a learning material to view and edit it here.
                </p>
              </div>
            ) : editing ? (
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="edit-mat-title">Title</Label>
                  <Input
                    id="edit-mat-title"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="edit-mat-body">Markdown Content</Label>
                  <Textarea
                    id="edit-mat-body"
                    rows={14}
                    value={editMarkdown}
                    onChange={(e) => setEditMarkdown(e.target.value)}
                  />
                </div>
              </div>
            ) : (
              <>
                <pre className="max-h-[460px] overflow-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50/70 p-4 font-sans text-sm leading-relaxed text-slate-800">
                  {activeMaterial.content_markdown}
                </pre>
                {activeMaterial.citations.length > 0 && (
                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Source Citations
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {activeMaterial.citations.slice(0, 8).map((cit, idx) => (
                        <Badge key={`${cit.chunk_id}-${idx}`} variant="info">
                          [{cit.label || `S${idx + 1}`}] {cit.document_title}
                          {cit.page_number !== null && cit.page_number !== undefined
                            ? ` · p.${cit.page_number}`
                            : ""}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
