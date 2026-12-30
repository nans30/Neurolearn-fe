import { apiRequest } from "@/lib/api-client";
import { env } from "@/lib/env";
import { useAuthStore } from "@/stores/auth-store";
import type {
  ConversationDetail,
  ConversationSummary,
  TutorCitation,
  TutorMode,
} from "@/types/tutor";

export interface StreamHandlers {
  onCitations?: (citations: TutorCitation[], contextVersion: number) => void;
  onToken?: (delta: string) => void;
  onDone?: (payload: { message_id: string; context_version: number }) => void;
  onError?: (message: string) => void;
}

export const tutorService = {
  listConversations: (workspaceId: string): Promise<ConversationSummary[]> =>
    apiRequest<ConversationSummary[]>(
      `/workspaces/${workspaceId}/tutor/conversations`,
      { cache: "no-store" },
    ),

  createConversation: (
    workspaceId: string,
    payload: { title?: string; tutor_mode?: TutorMode; custom_instructions?: string },
  ): Promise<ConversationSummary> =>
    apiRequest<ConversationSummary>(
      `/workspaces/${workspaceId}/tutor/conversations`,
      {
        method: "POST",
        body: payload,
      },
    ),

  getConversation: (
    workspaceId: string,
    conversationId: string,
  ): Promise<ConversationDetail> =>
    apiRequest<ConversationDetail>(
      `/workspaces/${workspaceId}/tutor/conversations/${conversationId}`,
      { cache: "no-store" },
    ),

  deleteConversation: (
    workspaceId: string,
    conversationId: string,
  ): Promise<void> =>
    apiRequest<void>(
      `/workspaces/${workspaceId}/tutor/conversations/${conversationId}`,
      { method: "DELETE" },
    ),

  streamMessage: async (
    workspaceId: string,
    conversationId: string,
    payload: { content: string; tutor_mode?: TutorMode },
    handlers: StreamHandlers,
  ): Promise<void> => {
    const base = env.NEXT_PUBLIC_API_BASE_URL.replace(/\/+$/, "");
    const token = useAuthStore.getState().accessToken;
    const response = await fetch(
      `${base}/workspaces/${workspaceId}/tutor/conversations/${conversationId}/stream`,
      {
        method: "POST",
        headers: {
          Accept: "text/event-stream",
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      },
    );

    if (!response.ok || !response.body) {
      throw new Error(`Streaming request failed with status ${response.status}.`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    const dispatchBlock = (block: string) => {
      let eventName = "message";
      const dataLines: string[] = [];
      for (const line of block.split(/\r?\n/)) {
        if (line.startsWith("event:")) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith("data:")) {
          dataLines.push(line.slice(5).trim());
        }
      }
      if (!dataLines.length) return;
      const parsed = JSON.parse(dataLines.join("\n")) as Record<string, unknown>;
      if (eventName === "citations") {
        handlers.onCitations?.(
          (parsed.citations as TutorCitation[]) ?? [],
          Number(parsed.context_version ?? 1),
        );
      } else if (eventName === "token") {
        handlers.onToken?.(String(parsed.delta ?? ""));
      } else if (eventName === "done") {
        handlers.onDone?.({
          message_id: String(parsed.message_id ?? ""),
          context_version: Number(parsed.context_version ?? 1),
        });
      } else if (eventName === "error") {
        handlers.onError?.(String(parsed.message ?? "Streaming failed."));
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split(/\r?\n\r?\n/);
      buffer = parts.pop() ?? "";
      for (const part of parts) {
        if (part.trim()) dispatchBlock(part);
      }
    }
    if (buffer.trim()) {
      dispatchBlock(buffer);
    }
  },
};
