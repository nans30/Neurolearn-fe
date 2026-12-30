import { apiRequest } from "@/lib/api-client";
import type {
  AdaptiveDashboard,
  AnalyticsOverview,
  AvailabilitySlot,
  LearningRecommendation,
  RescheduleResponse,
  ScheduleGenerateResponse,
  StudyGoal,
  StudyTask,
} from "@/types/adaptive-planner";

export const adaptiveService = {
  getDashboard: (workspaceId: string): Promise<AdaptiveDashboard> =>
    apiRequest<AdaptiveDashboard>(`/workspaces/${workspaceId}/adaptive/dashboard`, {
      cache: "no-store",
    }),

  analyze: (workspaceId: string): Promise<AdaptiveDashboard> =>
    apiRequest<AdaptiveDashboard>(`/workspaces/${workspaceId}/adaptive/analyze`, {
      method: "POST",
    }),

  updateRecommendation: (
    workspaceId: string,
    recId: string,
    status: "completed" | "dismissed",
  ): Promise<LearningRecommendation> =>
    apiRequest<LearningRecommendation>(
      `/workspaces/${workspaceId}/adaptive/recommendations/${recId}`,
      { method: "PATCH", body: { status } },
    ),
};

export const plannerService = {
  listGoals: (workspaceId: string): Promise<StudyGoal[]> =>
    apiRequest<StudyGoal[]>(`/workspaces/${workspaceId}/planner/goals`, {
      cache: "no-store",
    }),

  createGoal: (
    workspaceId: string,
    payload: {
      title: string;
      target_date?: string | null;
      priority: "high" | "medium" | "low";
      target_mastery?: number;
    },
  ): Promise<StudyGoal> =>
    apiRequest<StudyGoal>(`/workspaces/${workspaceId}/planner/goals`, {
      method: "POST",
      body: payload,
    }),

  deleteGoal: (workspaceId: string, goalId: string): Promise<void> =>
    apiRequest<void>(`/workspaces/${workspaceId}/planner/goals/${goalId}`, {
      method: "DELETE",
    }),

  getAvailability: (workspaceId: string): Promise<AvailabilitySlot[]> =>
    apiRequest<AvailabilitySlot[]>(
      `/workspaces/${workspaceId}/planner/availability`,
      { cache: "no-store" },
    ),

  updateAvailability: (
    workspaceId: string,
    slots: AvailabilitySlot[],
  ): Promise<AvailabilitySlot[]> =>
    apiRequest<AvailabilitySlot[]>(
      `/workspaces/${workspaceId}/planner/availability`,
      { method: "PUT", body: { slots } },
    ),

  listTasks: (workspaceId: string): Promise<StudyTask[]> =>
    apiRequest<StudyTask[]>(`/workspaces/${workspaceId}/planner/tasks`, {
      cache: "no-store",
    }),

  generateSchedule: (
    workspaceId: string,
    days = 7,
  ): Promise<ScheduleGenerateResponse> =>
    apiRequest<ScheduleGenerateResponse>(
      `/workspaces/${workspaceId}/planner/generate`,
      { method: "POST", body: { days } },
    ),

  rescheduleMissed: (workspaceId: string): Promise<RescheduleResponse> =>
    apiRequest<RescheduleResponse>(
      `/workspaces/${workspaceId}/planner/reschedule`,
      { method: "POST" },
    ),

  completeTask: (
    workspaceId: string,
    taskId: string,
    actualMinutes?: number,
  ): Promise<StudyTask> =>
    apiRequest<StudyTask>(
      `/workspaces/${workspaceId}/planner/tasks/${taskId}/complete`,
      { method: "PATCH", body: { actual_minutes: actualMinutes ?? null } },
    ),
};

export const analyticsService = {
  getOverview: (workspaceId: string): Promise<AnalyticsOverview> =>
    apiRequest<AnalyticsOverview>(
      `/workspaces/${workspaceId}/analytics/overview`,
      { cache: "no-store" },
    ),
};
