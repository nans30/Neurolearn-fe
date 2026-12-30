"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Link2,
  Loader2,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useRef, useState } from "react";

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
import { documentService } from "@/services/document.service";
import type { DocumentItem, DocumentStatus } from "@/types/document";

type IngestTab = "file" | "text" | "url";

const ACCEPTED_FILE_EXTENSIONS =
  ".pdf,.docx,.pptx,.xlsx,.txt,.md,.jpg,.jpeg,.png,.webp,.mp3,.wav,.m4a,.mp4,.mov";

function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** idx).toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

function statusBadge(status: string) {
  switch (status) {
    case "completed":
      return (
        <Badge variant="success">
          <CheckCircle2 className="h-3 w-3" />
          Completed
        </Badge>
      );
    case "failed":
      return (
        <Badge variant="danger">
          <AlertCircle className="h-3 w-3" />
          Failed
        </Badge>
      );
    case "processing":
      return (
        <Badge variant="info">
          <Loader2 className="h-3 w-3 animate-spin" />
          Processing
        </Badge>
      );
    default:
      return (
        <Badge variant="warning">
          <Clock className="h-3 w-3" />
          {status === "queued" ? "Queued" : "Uploaded"}
        </Badge>
      );
  }
}

export function WorkspaceDocumentsView({
  workspaceId,
  workspaceName,
  canEdit = true,
}: {
  workspaceId: string;
  workspaceName?: string;
  canEdit?: boolean;
}) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState<IngestTab>("file");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [manualTitle, setManualTitle] = useState("");
  const [manualContent, setManualContent] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [youtubeTitle, setYoutubeTitle] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<DocumentStatus | "">("");
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);

  const listQuery = useQuery({
    queryKey: ["documents", workspaceId, { search, statusFilter }],
    queryFn: () =>
      documentService.list(workspaceId, {
        search,
        status: statusFilter,
        page: 1,
        pageSize: 50,
      }),
    refetchInterval: (query) => {
      const items = query.state.data?.items ?? [];
      const hasInFlight = items.some((doc) =>
        ["uploaded", "queued", "processing"].includes(doc.status),
      );
      return hasInFlight ? 2000 : false;
    },
  });

  const detailQuery = useQuery({
    queryKey: ["documents", workspaceId, "detail", selectedDocId],
    queryFn: () => documentService.getDetail(workspaceId, selectedDocId!),
    enabled: Boolean(selectedDocId),
  });

  const uploadMutation = useMutation({
    mutationFn: (files: File[]) => documentService.uploadFiles(workspaceId, files),
    onSuccess: (res) => {
      setSelectedFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
      const skippedMsg =
        res.skipped_duplicates.length > 0
          ? ` Skipped duplicate(s): ${res.skipped_duplicates.join(", ")}.`
          : "";
      setNotice(
        `Queued ${res.documents.length} document(s) for ingestion.${skippedMsg}`,
      );
      void queryClient.invalidateQueries({ queryKey: ["documents", workspaceId] });
    },
  });

  const textMutation = useMutation({
    mutationFn: (payload: { title: string; content: string }) =>
      documentService.ingestText(workspaceId, payload),
    onSuccess: (doc) => {
      setManualTitle("");
      setManualContent("");
      setNotice(`Queued manual text "${doc.title}" for processing.`);
      void queryClient.invalidateQueries({ queryKey: ["documents", workspaceId] });
    },
  });

  const urlMutation = useMutation({
    mutationFn: (payload: { url: string; title?: string }) =>
      documentService.ingestUrl(workspaceId, payload),
    onSuccess: (doc) => {
      setYoutubeUrl("");
      setYoutubeTitle("");
      setNotice(`Queued YouTube URL "${doc.title}".`);
      void queryClient.invalidateQueries({ queryKey: ["documents", workspaceId] });
    },
  });

  const retryMutation = useMutation({
    mutationFn: (documentId: string) => documentService.retry(workspaceId, documentId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["documents", workspaceId] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (documentId: string) => documentService.delete(workspaceId, documentId),
    onSuccess: (_, deletedId) => {
      if (selectedDocId === deletedId) setSelectedDocId(null);
      void queryClient.invalidateQueries({ queryKey: ["documents", workspaceId] });
    },
  });

  const activeError =
    uploadMutation.error || textMutation.error || urlMutation.error;
  const errorMessage =
    activeError instanceof ApiClientError
      ? activeError.message
      : activeError?.message;

  const handleFileSelect = (fileList: FileList | null) => {
    if (!fileList) return;
    setNotice(null);
    setSelectedFiles(Array.from(fileList).slice(0, 10));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Documents {workspaceName ? `— ${workspaceName}` : ""}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Upload learning resources, paste study notes, or add URLs. Processing runs asynchronously so every source becomes structured knowledge.
        </p>
      </div>

      {canEdit && (
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Add Learning Material</CardTitle>
                <CardDescription>
                  Supports PDF, DOCX, PPTX, XLSX, TXT/MD, images, audio/video, manual notes, and YouTube URLs.
                </CardDescription>
              </div>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
                {(
                  [
                    { id: "file", label: "Upload Files", icon: Upload },
                    { id: "text", label: "Manual Text", icon: FileText },
                    { id: "url", label: "YouTube URL", icon: Link2 },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(tab.id);
                        setNotice(null);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        activeTab === tab.id
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {notice && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                {notice}
              </div>
            )}
            {errorMessage && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {errorMessage}
              </div>
            )}

            {activeTab === "file" && (
              <div className="space-y-4">
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-8 text-center">
                  <Upload className="h-6 w-6 text-slate-500" />
                  <p className="mt-2 text-sm font-medium text-slate-900">
                    Select up to 10 files (max 25 MB each)
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    PDF, DOCX, PPTX, XLSX, TXT, MD, PNG/JPG/WEBP, MP3/WAV/M4A, MP4/MOV
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept={ACCEPTED_FILE_EXTENSIONS}
                    className="hidden"
                    onChange={(e) => handleFileSelect(e.target.files)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-4"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Choose Files
                  </Button>
                </div>

                {selectedFiles.length > 0 && (
                  <div className="space-y-3">
                    <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
                      {selectedFiles.map((file, idx) => (
                        <li
                          key={`${file.name}-${idx}`}
                          className="flex items-center justify-between px-3 py-2 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-800">
                              {file.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {formatBytes(file.size)}
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Remove ${file.name}`}
                            onClick={() =>
                              setSelectedFiles((prev) =>
                                prev.filter((_, i) => i !== idx),
                              )
                            }
                          >
                            <X className="h-4 w-4 text-slate-500" />
                          </Button>
                        </li>
                      ))}
                    </ul>
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        disabled={uploadMutation.isPending}
                        onClick={() => uploadMutation.mutate(selectedFiles)}
                      >
                        {uploadMutation.isPending
                          ? "Uploading..."
                          : `Upload ${selectedFiles.length} File${selectedFiles.length > 1 ? "s" : ""}`}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === "text" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setNotice(null);
                  textMutation.mutate({
                    title: manualTitle,
                    content: manualContent,
                  });
                }}
                className="space-y-4"
              >
                <div className="space-y-1.5">
                  <Label htmlFor="manual-title">Document title</Label>
                  <Input
                    id="manual-title"
                    required
                    minLength={2}
                    placeholder="e.g. Lecture 3 — Graph Traversal Notes"
                    value={manualTitle}
                    onChange={(e) => setManualTitle(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="manual-content">Study text content</Label>
                  <Textarea
                    id="manual-content"
                    required
                    minLength={10}
                    rows={6}
                    placeholder="Paste lecture notes, definitions, or reading excerpts..."
                    value={manualContent}
                    onChange={(e) => setManualContent(e.target.value)}
                  />
                </div>
                <div className="flex justify-end">
                  <Button type="submit" disabled={textMutation.isPending}>
                    {textMutation.isPending ? "Saving..." : "Ingest Text"}
                  </Button>
                </div>
              </form>
            )}

            {activeTab === "url" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setNotice(null);
                  urlMutation.mutate({
                    url: youtubeUrl,
                    title: youtubeTitle.trim() || undefined,
                  });
                }}
                className="space-y-4"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="yt-url">YouTube URL</Label>
                    <Input
                      id="yt-url"
                      required
                      type="url"
                      placeholder="https://www.youtube.com/watch?v=..."
                      value={youtubeUrl}
                      onChange={(e) => setYoutubeUrl(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="yt-title">Custom title (optional)</Label>
                    <Input
                      id="yt-title"
                      placeholder="e.g. MIT 6.006 Lecture 4"
                      value={youtubeTitle}
                      onChange={(e) => setYoutubeTitle(e.target.value)}
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button type="submit" disabled={urlMutation.isPending}>
                    {urlMutation.isPending ? "Queueing..." : "Add YouTube URL"}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <Input
            aria-label="Search documents"
            placeholder="Search documents by title or filename..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select
          aria-label="Filter by status"
          className="sm:w-48"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as DocumentStatus | "")}
        >
          <option value="">All statuses</option>
          <option value="queued">Queued</option>
          <option value="processing">Processing</option>
          <option value="completed">Completed</option>
          <option value="failed">Failed</option>
        </Select>
      </div>

      {listQuery.isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : listQuery.isError ? (
        <Card>
          <CardContent>
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              Failed to load documents: {listQuery.error.message}
            </div>
          </CardContent>
        </Card>
      ) : listQuery.data.items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <FileText className="h-8 w-8 text-slate-400" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              No documents in this workspace yet
            </h2>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              Upload a PDF, Office document, or manual study note above to start building your knowledge base.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {listQuery.data.items.map((doc: DocumentItem) => (
            <Card key={doc.id}>
              <CardContent className="space-y-3">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {doc.title}
                      </p>
                      {statusBadge(doc.status)}
                      {doc.file_extension && (
                        <Badge variant="neutral">
                          .{doc.file_extension.toUpperCase()}
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {doc.original_filename || doc.source_url || doc.source_type} ·{" "}
                      {formatBytes(doc.file_size_bytes)} · v{doc.current_version}
                      {doc.word_count > 0 ? ` · ${doc.word_count.toLocaleString()} words` : ""}
                      {doc.page_count ? ` · ${doc.page_count} page(s)` : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setSelectedDocId((prev) => (prev === doc.id ? null : doc.id))
                      }
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {selectedDocId === doc.id ? "Hide" : "Inspect"}
                    </Button>
                    {canEdit && doc.status === "failed" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={retryMutation.isPending}
                        onClick={() => retryMutation.mutate(doc.id)}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Retry
                      </Button>
                    )}
                    {canEdit && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${doc.title}`}
                        disabled={deleteMutation.isPending}
                        onClick={() => {
                          if (window.confirm(`Delete document "${doc.title}"?`)) {
                            deleteMutation.mutate(doc.id);
                          }
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-slate-500 hover:text-red-600" />
                      </Button>
                    )}
                  </div>
                </div>

                {["uploaded", "queued", "processing"].includes(doc.status) && (
                  <div className="space-y-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full bg-slate-900 transition-all"
                        style={{ width: `${Math.max(doc.progress_percent, 8)}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Ingestion progress: {doc.progress_percent}%
                    </p>
                  </div>
                )}

                {doc.error_message && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {doc.error_message}
                  </div>
                )}

                {selectedDocId === doc.id && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-sm">
                    {detailQuery.isPending ? (
                      <Skeleton className="h-20 w-full" />
                    ) : detailQuery.isError ? (
                      <p className="text-xs text-red-600">
                        {detailQuery.error.message}
                      </p>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                          <span>Sections extracted: {detailQuery.data.sections_count}</span>
                          <span>
                            Jobs recorded: {detailQuery.data.recent_jobs.length}
                          </span>
                        </div>
                        {detailQuery.data.extracted_text_preview ? (
                          <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-md border border-slate-200 bg-white p-3 font-sans text-xs leading-relaxed text-slate-700">
                            {detailQuery.data.extracted_text_preview}
                          </pre>
                        ) : (
                          <p className="text-xs text-slate-500">
                            No extracted text available yet.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
