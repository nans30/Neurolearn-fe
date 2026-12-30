"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  MessageSquarePlus,
  Send,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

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
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { tutorService } from "@/services/tutor.service";
import {
  TUTOR_MODES,
  type TutorCitation,
  type TutorMode,
} from "@/types/tutor";

export function WorkspaceTutorView({
  workspaceId,
  workspaceName,
}: {
  workspaceId: string;
  workspaceName?: string;
}) {
  const queryClient = useQueryClient();

  const [activeConvoId, setActiveConvoId] = useState<string | null>(null);
  const [tutorMode, setTutorMode] = useState<TutorMode>("standard");
  const [question, setQuestion] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [pendingUserText, setPendingUserText] = useState<string | null>(null);
  const [streamedReply, setStreamedReply] = useState("");
  const [streamedCitations, setStreamedCitations] = useState<TutorCitation[]>([]);
  const [streamError, setStreamError] = useState<string | null>(null);

  const convosQuery = useQuery({
    queryKey: ["tutor", workspaceId, "conversations"],
    queryFn: () => tutorService.listConversations(workspaceId),
  });

  useEffect(() => {
    const items = convosQuery.data ?? [];
    if (!activeConvoId && items.length > 0 && items[0]) {
      setActiveConvoId(items[0].id);
    }
  }, [activeConvoId, convosQuery.data]);

  const detailQuery = useQuery({
    queryKey: ["tutor", workspaceId, "conversation", activeConvoId],
    queryFn: () => tutorService.getConversation(workspaceId, activeConvoId!),
    enabled: Boolean(activeConvoId),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      tutorService.createConversation(workspaceId, {
        title: "New Study Session",
        tutor_mode: tutorMode,
      }),
    onSuccess: (created) => {
      setActiveConvoId(created.id);
      void queryClient.invalidateQueries({
        queryKey: ["tutor", workspaceId, "conversations"],
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (convoId: string) =>
      tutorService.deleteConversation(workspaceId, convoId),
    onSuccess: (_, deletedId) => {
      if (activeConvoId === deletedId) setActiveConvoId(null);
      void queryClient.invalidateQueries({
        queryKey: ["tutor", workspaceId, "conversations"],
      });
    },
  });

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (trimmed.length < 2 || streaming) return;

    setStreamError(null);
    setStreaming(true);
    setPendingUserText(trimmed);
    setStreamedReply("");
    setStreamedCitations([]);
    setQuestion("");

    try {
      let targetConvoId = activeConvoId;
      if (!targetConvoId) {
        const created = await tutorService.createConversation(workspaceId, {
          title: trimmed.slice(0, 80),
          tutor_mode: tutorMode,
        });
        targetConvoId = created.id;
        setActiveConvoId(created.id);
      }

      await tutorService.streamMessage(
        workspaceId,
        targetConvoId,
        { content: trimmed, tutor_mode: tutorMode },
        {
          onCitations: (cits) => setStreamedCitations(cits),
          onToken: (delta) => setStreamedReply((prev) => prev + delta),
          onError: (msg) => setStreamError(msg),
        },
      );

      await queryClient.invalidateQueries({
        queryKey: ["tutor", workspaceId],
      });
    } catch (err) {
      setStreamError(
        err instanceof Error ? err.message : "Failed to stream response.",
      );
    } finally {
      setStreaming(false);
      setPendingUserText(null);
      setStreamedReply("");
      setStreamedCitations([]);
    }
  };

  const messages = detailQuery.data?.messages ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            AI Personal Tutor {workspaceName ? `— ${workspaceName}` : ""}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Answers are grounded in your workspace documents with real-time SSE streaming and verifiable citations.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select
            aria-label="Tutor explanation mode"
            className="h-9 w-48"
            value={tutorMode}
            onChange={(e) => setTutorMode(e.target.value as TutorMode)}
          >
            {TUTOR_MODES.map((m) => (
              <option key={m.value} value={m.value}>
                Mode: {m.label}
              </option>
            ))}
          </Select>
          <Button
            type="button"
            variant="outline"
            onClick={() => createMutation.mutate()}
            disabled={createMutation.isPending}
          >
            <MessageSquarePlus className="h-4 w-4" />
            New Chat
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-sm">Conversations</CardTitle>
            <CardDescription className="text-xs">
              Workspace-isolated history
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {convosQuery.isPending ? (
              <div className="space-y-2">
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-full" />
              </div>
            ) : (convosQuery.data?.length ?? 0) === 0 ? (
              <p className="text-xs text-slate-500">
                Ask your first question to start a session.
              </p>
            ) : (
              convosQuery.data?.map((convo) => (
                <div
                  key={convo.id}
                  className={`flex items-center justify-between gap-1 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                    activeConvoId === convo.id
                      ? "bg-slate-900 font-medium text-white"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <button
                    type="button"
                    className="min-w-0 flex-1 truncate text-left"
                    onClick={() => setActiveConvoId(convo.id)}
                  >
                    {convo.title}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${convo.title}`}
                    onClick={() => deleteMutation.mutate(convo.id)}
                    className="shrink-0 opacity-70 hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="flex flex-col lg:col-span-3">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm">
                {detailQuery.data?.title || "Start a Grounded Study Session"}
              </CardTitle>
              <Link
                href={`/workspaces/${workspaceId}/documents`}
                className="text-xs font-medium text-slate-500 hover:text-slate-900"
              >
                Upload sources
              </Link>
            </div>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col gap-4">
            <div className="min-h-[360px] max-h-[520px] space-y-4 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/50 p-4">
              {messages.length === 0 && !pendingUserText ? (
                <div className="flex h-full min-h-[280px] flex-col items-center justify-center text-center">
                  <BookOpen className="h-7 w-7 text-slate-400" />
                  <p className="mt-3 text-sm font-medium text-slate-900">
                    Ask anything from your uploaded materials
                  </p>
                  <p className="mt-1 max-w-md text-xs text-slate-500">
                    Every answer cites the exact workspace document, page/section, and chunk used—never fabricated sources.
                  </p>
                </div>
              ) : (
                <>
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        msg.role === "user" ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                          msg.role === "user"
                            ? "bg-slate-900 text-white"
                            : "border border-slate-200 bg-white text-slate-800"
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                        {msg.role === "assistant" && msg.citations.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-2.5">
                            {msg.citations.map((cit, idx) => (
                              <Badge key={`${cit.chunk_id}-${idx}`} variant="info">
                                [{cit.label || `S${idx + 1}`}] {cit.document_title}
                                {cit.page_number !== null && cit.page_number !== undefined
                                  ? ` · p.${cit.page_number}`
                                  : ""}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}

                  {pendingUserText && (
                    <div className="flex flex-col items-end">
                      <div className="max-w-[88%] rounded-xl bg-slate-900 px-4 py-3 text-sm text-white">
                        {pendingUserText}
                      </div>
                    </div>
                  )}

                  {streaming && (
                    <div className="flex flex-col items-start">
                      <div className="max-w-[88%] rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm leading-relaxed text-slate-800">
                        <p className="whitespace-pre-wrap">
                          {streamedReply || "Retrieving workspace sources..."}
                        </p>
                        {streamedCitations.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-2.5">
                            {streamedCitations.map((cit, idx) => (
                              <Badge key={`${cit.chunk_id}-${idx}`} variant="info">
                                [{cit.label || `S${idx + 1}`}] {cit.document_title}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {streamError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
              >
                {streamError}
              </div>
            )}

            <form onSubmit={handleSend} className="flex gap-2">
              <Input
                aria-label="Ask the AI Tutor"
                placeholder="Ask a question grounded in your workspace documents..."
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                disabled={streaming}
              />
              <Button
                type="submit"
                disabled={streaming || question.trim().length < 2}
              >
                <Send className="h-4 w-4" />
                {streaming ? "Streaming..." : "Send"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
