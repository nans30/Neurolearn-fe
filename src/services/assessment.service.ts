import { apiRequest } from "@/lib/api-client";
import type {
  AttemptResult,
  AttemptStart,
  MasteryOverview,
  QuizDetail,
  QuizSummary,
} from "@/types/learning";

export const assessmentService = {
  listQuizzes: (workspaceId: string): Promise<QuizSummary[]> =>
    apiRequest<QuizSummary[]>(`/workspaces/${workspaceId}/assessments/quizzes`, {
      cache: "no-store",
    }),

  getQuiz: (workspaceId: string, quizId: string): Promise<QuizDetail> =>
    apiRequest<QuizDetail>(
      `/workspaces/${workspaceId}/assessments/quizzes/${quizId}`,
      { cache: "no-store" },
    ),

  createQuiz: (
    workspaceId: string,
    payload: {
      title: string;
      description?: string;
      auto_generate: boolean;
      question_count?: number;
    },
  ): Promise<QuizDetail> =>
    apiRequest<QuizDetail>(`/workspaces/${workspaceId}/assessments/quizzes`, {
      method: "POST",
      body: payload,
    }),

  deleteQuiz: (workspaceId: string, quizId: string): Promise<void> =>
    apiRequest<void>(`/workspaces/${workspaceId}/assessments/quizzes/${quizId}`, {
      method: "DELETE",
    }),

  startAttempt: (workspaceId: string, quizId: string): Promise<AttemptStart> =>
    apiRequest<AttemptStart>(
      `/workspaces/${workspaceId}/assessments/quizzes/${quizId}/attempts`,
      { method: "POST" },
    ),

  submitAttempt: (
    workspaceId: string,
    attemptId: string,
    payload: {
      answers: Array<{ question_id: string; answer: unknown }>;
      time_spent_seconds: number;
    },
  ): Promise<AttemptResult> =>
    apiRequest<AttemptResult>(
      `/workspaces/${workspaceId}/assessments/attempts/${attemptId}/submit`,
      { method: "POST", body: payload },
    ),

  listAttempts: (
    workspaceId: string,
    quizId: string,
  ): Promise<AttemptResult[]> =>
    apiRequest<AttemptResult[]>(
      `/workspaces/${workspaceId}/assessments/quizzes/${quizId}/attempts`,
      { cache: "no-store" },
    ),

  getMastery: (workspaceId: string): Promise<MasteryOverview> =>
    apiRequest<MasteryOverview>(`/workspaces/${workspaceId}/adaptive/mastery`, {
      cache: "no-store",
    }),
};
