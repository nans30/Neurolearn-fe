"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pin, Plus, Search, Trash2, Users } from "lucide-react";
import Link from "next/link";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { notesService } from "@/services/phase8.service";
import type { WorkspaceNote } from "@/types/phase8";

export function WorkspaceNotesView({
  workspaceId,
  workspaceName,
}: {
  workspaceId: string;
  workspaceName?: string;
}) {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [activeTag, setActiveTag] = useState<string>("");
  const [selectedNote, setSelectedNote] = useState<WorkspaceNote | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tagsRaw, setTagsRaw] = useState("");
  const [isPinned, setIsPinned] = useState(false);

  const notesQuery = useQuery({
    queryKey: ["notes", workspaceId, activeTag, search],
    queryFn: () =>
      notesService.list(workspaceId, {
        tag: activeTag || undefined,
        search: search.trim() || undefined,
      }),
  });

  const parseTags = (raw: string) =>
    raw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        title: title.trim(),
        content_markdown: content,
        tags: parseTags(tagsRaw),
        is_pinned: isPinned,
      };
      if (selectedNote) {
        return notesService.update(selectedNote.id, payload);
      }
      return notesService.create(workspaceId, payload);
    },
    onSuccess: (saved) => {
      setSelectedNote(saved);
      void queryClient.invalidateQueries({ queryKey: ["notes", workspaceId] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (noteId: string) => notesService.remove(noteId),
    onSuccess: () => {
      setSelectedNote(null);
      setTitle("");
      setContent("");
      setTagsRaw("");
      setIsPinned(false);
      void queryClient.invalidateQueries({ queryKey: ["notes", workspaceId] });
    },
  });

  const loadNote = (note: WorkspaceNote) => {
    setSelectedNote(note);
    setTitle(note.title);
    setContent(note.content_markdown);
    setTagsRaw(note.tags.join(", "));
    setIsPinned(note.is_pinned);
  };

  const resetForm = () => {
    setSelectedNote(null);
    setTitle("");
    setContent("");
    setTagsRaw("");
    setIsPinned(false);
  };

  const allTags = Array.from(
    new Set((notesQuery.data ?? []).flatMap((n) => n.tags)),
  ).sort();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Collaborative Notes
          </h1>
          <p className="text-sm text-slate-600">
            Shared Markdown knowledge notes with tags and workspace RBAC
            {workspaceName ? ` · ${workspaceName}` : ""}.
          </p>
        </div>
        <Link href={`/workspaces/${workspaceId}`}>
          <Button type="button" variant="outline" size="sm">
            <Users className="mr-1.5 h-4 w-4" />
            Manage Collaborators
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Notes ({notesQuery.data?.length ?? 0})</CardTitle>
              <Button type="button" size="sm" variant="outline" onClick={resetForm}>
                <Plus className="mr-1 h-3.5 w-3.5" />
                New
              </Button>
            </div>
            <div className="relative mt-2">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                className="pl-8"
                placeholder="Search notes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {allTags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTag("")}
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    !activeTag ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  All
                </button>
                {allTags.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setActiveTag(t === activeTag ? "" : t)}
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      activeTag === t
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    #{t}
                  </button>
                ))}
              </div>
            )}
          </CardHeader>
          <CardContent className="space-y-2">
            {notesQuery.isPending ? (
              <Skeleton className="h-40 w-full" />
            ) : (notesQuery.data ?? []).length === 0 ? (
              <p className="text-sm text-slate-500">No notes yet. Create one on the right.</p>
            ) : (
              (notesQuery.data ?? []).map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => loadNote(n)}
                  className={`w-full rounded-lg border p-3 text-left transition ${
                    selectedNote?.id === n.id
                      ? "border-slate-900 bg-slate-50"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-slate-900">{n.title}</p>
                    {n.is_pinned && <Pin className="h-3.5 w-3.5 shrink-0 text-amber-600" />}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {n.tags.map((tag) => (
                      <Badge key={tag} variant="neutral" className="text-[10px]">
                        #{tag}
                      </Badge>
                    ))}
                  </div>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{selectedNote ? "Edit Note" : "Create New Note"}</CardTitle>
            <CardDescription>
              Editors and owners can create and update shared notes; viewers have read-only access.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="note-title">Title</Label>
              <Input
                id="note-title"
                placeholder="e.g. Stack vs Queue Summary"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="note-tags">Tags (comma-separated)</Label>
                <Input
                  id="note-tags"
                  placeholder="exam-prep, algorithms, lifo"
                  value={tagsRaw}
                  onChange={(e) => setTagsRaw(e.target.value)}
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={isPinned}
                    onChange={(e) => setIsPinned(e.target.checked)}
                  />
                  Pin note to top of workspace
                </label>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="note-md">Markdown Content</Label>
              <Textarea
                id="note-md"
                rows={10}
                placeholder="Write structured notes, formulas, or key definitions..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              {selectedNote ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate(selectedNote.id)}
                >
                  <Trash2 className="mr-1.5 h-4 w-4 text-red-600" />
                  Delete
                </Button>
              ) : (
                <span />
              )}
              <Button
                type="button"
                disabled={!title.trim() || saveMutation.isPending}
                onClick={() => saveMutation.mutate()}
              >
                {saveMutation.isPending
                  ? "Saving..."
                  : selectedNote
                    ? "Save Changes"
                    : "Create Note"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
