import { apiRequest } from "@/lib/api-client";
import type {
  AdminWorkspaceOverview,
  AudioSession,
  BoardEdge,
  BoardNode,
  CodingChallenge,
  CodingSubmission,
  DebateSession,
  EvaluationRun,
  ExamBlueprint,
  ExamResult,
  ExamSessionStart,
  ExamSessionSummary,
  StudyBoard,
  WorkspaceNote,
} from "@/types/phase8";

export const notesService = {
  list(workspaceId: string, params?: { tag?: string; search?: string }): Promise<WorkspaceNote[]> {
    const query = new URLSearchParams();
    if (params?.tag) query.set("tag", params.tag);
    if (params?.search) query.set("search", params.search);
    const qs = query.toString();
    return apiRequest<WorkspaceNote[]>(
      `/notes/workspaces/${workspaceId}${qs ? `?${qs}` : ""}`,
      { cache: "no-store" },
    );
  },
  create(
    workspaceId: string,
    payload: {
      title: string;
      content_markdown: string;
      tags: string[];
      is_pinned?: boolean;
    },
  ): Promise<WorkspaceNote> {
    return apiRequest<WorkspaceNote>(`/notes/workspaces/${workspaceId}`, {
      method: "POST",
      body: payload,
    });
  },
  update(
    noteId: string,
    payload: {
      title?: string;
      content_markdown?: string;
      tags?: string[];
      is_pinned?: boolean;
    },
  ): Promise<WorkspaceNote> {
    return apiRequest<WorkspaceNote>(`/notes/${noteId}`, {
      method: "PATCH",
      body: payload,
    });
  },
  remove(noteId: string): Promise<void> {
    return apiRequest<void>(`/notes/${noteId}`, { method: "DELETE" });
  },
};

export const examsService = {
  listBlueprints(workspaceId: string): Promise<ExamBlueprint[]> {
    return apiRequest<ExamBlueprint[]>(`/exams/workspaces/${workspaceId}/blueprints`, {
      cache: "no-store",
    });
  },
  createBlueprint(
    workspaceId: string,
    payload: {
      title: string;
      description?: string;
      duration_minutes: number;
      passing_score: number;
      question_count: number;
    },
  ): Promise<ExamBlueprint> {
    return apiRequest<ExamBlueprint>(`/exams/workspaces/${workspaceId}/blueprints`, {
      method: "POST",
      body: payload,
    });
  },
  startSession(blueprintId: string): Promise<ExamSessionStart> {
    return apiRequest<ExamSessionStart>(`/exams/blueprints/${blueprintId}/start`, {
      method: "POST",
      body: {},
    });
  },
  submitSession(
    sessionId: string,
    payload: {
      answers: Array<{ question_id: string; submitted_answer: unknown }>;
      time_spent_seconds: number;
    },
  ): Promise<ExamResult> {
    return apiRequest<ExamResult>(`/exams/sessions/${sessionId}/submit`, {
      method: "POST",
      body: payload,
    });
  },
  getResult(sessionId: string): Promise<ExamResult> {
    return apiRequest<ExamResult>(`/exams/sessions/${sessionId}/result`, {
      cache: "no-store",
    });
  },
  listSessions(workspaceId: string): Promise<ExamSessionSummary[]> {
    return apiRequest<ExamSessionSummary[]>(`/exams/workspaces/${workspaceId}/sessions`, {
      cache: "no-store",
    });
  },
};

export const studioService = {
  // Interactive Boards
  listBoards(workspaceId: string): Promise<StudyBoard[]> {
    return apiRequest<StudyBoard[]>(`/studio/workspaces/${workspaceId}/boards`, {
      cache: "no-store",
    });
  },
  createBoardFromKnowledge(workspaceId: string, title?: string): Promise<StudyBoard> {
    const qs = title ? `?title=${encodeURIComponent(title)}` : "";
    return apiRequest<StudyBoard>(
      `/studio/workspaces/${workspaceId}/boards/from-knowledge${qs}`,
      { method: "POST", body: {} },
    );
  },
  updateBoard(
    boardId: string,
    payload: { title?: string; nodes?: BoardNode[]; edges?: BoardEdge[] },
  ): Promise<StudyBoard> {
    return apiRequest<StudyBoard>(`/studio/boards/${boardId}`, {
      method: "PATCH",
      body: payload,
    });
  },
  deleteBoard(boardId: string): Promise<void> {
    return apiRequest<void>(`/studio/boards/${boardId}`, { method: "DELETE" });
  },

  // AI Debate
  listDebates(workspaceId: string): Promise<DebateSession[]> {
    return apiRequest<DebateSession[]>(`/studio/workspaces/${workspaceId}/debates`, {
      cache: "no-store",
    });
  },
  createDebate(
    workspaceId: string,
    payload: { topic: string; proposition: string; user_stance: "for" | "against" },
  ): Promise<DebateSession> {
    return apiRequest<DebateSession>(`/studio/workspaces/${workspaceId}/debates`, {
      method: "POST",
      body: payload,
    });
  },
  addDebateTurn(sessionId: string, argument: string): Promise<DebateSession> {
    return apiRequest<DebateSession>(`/studio/debates/${sessionId}/turns`, {
      method: "POST",
      body: { argument },
    });
  },
  finishDebate(sessionId: string): Promise<DebateSession> {
    return apiRequest<DebateSession>(`/studio/debates/${sessionId}/finish`, {
      method: "POST",
      body: {},
    });
  },

  // Voice Tutor & Podcast
  listAudioSessions(workspaceId: string): Promise<AudioSession[]> {
    return apiRequest<AudioSession[]>(`/studio/workspaces/${workspaceId}/audio`, {
      cache: "no-store",
    });
  },
  createVoiceTurn(
    workspaceId: string,
    payload: { transcript: string; title?: string },
  ): Promise<AudioSession> {
    return apiRequest<AudioSession>(`/studio/workspaces/${workspaceId}/voice-turn`, {
      method: "POST",
      body: payload,
    });
  },
  createPodcast(
    workspaceId: string,
    payload: { title: string; focus_topic?: string; target_minutes?: number },
  ): Promise<AudioSession> {
    return apiRequest<AudioSession>(`/studio/workspaces/${workspaceId}/podcast`, {
      method: "POST",
      body: payload,
    });
  },

  // Interactive Coding Lab
  listCodingChallenges(workspaceId: string): Promise<CodingChallenge[]> {
    return apiRequest<CodingChallenge[]>(
      `/studio/workspaces/${workspaceId}/coding/challenges`,
      { cache: "no-store" },
    );
  },
  generateCodingChallenge(
    workspaceId: string,
    payload: { topic?: string; difficulty?: "easy" | "medium" | "hard" },
  ): Promise<CodingChallenge> {
    return apiRequest<CodingChallenge>(
      `/studio/workspaces/${workspaceId}/coding/challenges/generate`,
      { method: "POST", body: payload },
    );
  },
  submitCode(challengeId: string, code: string): Promise<CodingSubmission> {
    return apiRequest<CodingSubmission>(`/studio/coding/challenges/${challengeId}/submit`, {
      method: "POST",
      body: { code },
    });
  },
  listSubmissions(challengeId: string): Promise<CodingSubmission[]> {
    return apiRequest<CodingSubmission[]>(
      `/studio/coding/challenges/${challengeId}/submissions`,
      { cache: "no-store" },
    );
  },
};

export const adminService = {
  getOverview(workspaceId: string): Promise<AdminWorkspaceOverview> {
    return apiRequest<AdminWorkspaceOverview>(`/admin/workspaces/${workspaceId}/overview`, {
      cache: "no-store",
    });
  },
  runEvaluation(
    workspaceId: string,
    payload: {
      eval_type: "rag_groundedness" | "tutor_citation_rate" | "mastery_coverage";
      notes?: string;
    },
  ): Promise<EvaluationRun> {
    return apiRequest<EvaluationRun>(`/admin/workspaces/${workspaceId}/evaluations/run`, {
      method: "POST",
      body: payload,
    });
  },
};
