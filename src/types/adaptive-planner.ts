export interface LearningGap {
  id: string;
  concept_id: string;
  concept_name: string;
  severity: "high" | "medium" | "low" | string;
  current_mastery: number;
  retention_estimate: number;
  reason: string;
  status: string;
  detected_at: string;
}

export interface LearningRecommendation {
  id: string;
  concept_id: string | null;
  concept_name: string | null;
  action_type: string;
  priority_score: number;
  title: string;
  rationale: string;
  estimated_minutes: number;
  status: string;
  created_at: string;
}

export interface LearningPathStep {
  step_number: number;
  concept_id: string;
  concept_name: string;
  current_mastery: number;
  retention_estimate: number;
  importance_score: number;
  recommended_action: string;
  reason: string;
  prerequisite_names: string[];
}

export interface AdaptiveDashboard {
  average_mastery: number;
  average_retention: number;
  tracked_concepts: number;
  total_workspace_concepts: number;
  open_gaps_count: number;
  gaps: LearningGap[];
  recommendations: LearningRecommendation[];
  learning_path: LearningPathStep[];
  recent_history: Array<{
    id: string;
    concept_id: string;
    concept_name: string;
    mastery_before: number;
    mastery_after: number;
    delta: number;
    evidence_source: string;
    is_success: boolean;
    recorded_at: string;
  }>;
}

export interface StudyGoal {
  id: string;
  workspace_id: string;
  title: string;
  description: string | null;
  target_date: string | null;
  priority: "high" | "medium" | "low" | string;
  target_mastery: number;
  status: string;
  created_at: string;
}

export interface AvailabilitySlot {
  weekday: number;
  available_minutes: number;
  preferred_start_hour: number;
  is_active: boolean;
}

export interface StudyTask {
  id: string;
  workspace_id: string;
  goal_id: string | null;
  concept_id: string | null;
  title: string;
  task_type: string;
  scheduled_date: string;
  estimated_minutes: number;
  priority_score: number;
  status: string;
  completed_at: string | null;
  notes: string | null;
}

export interface ScheduleGenerateResponse {
  tasks_created: number;
  total_scheduled_minutes: number;
  start_date: string;
  end_date: string;
  tasks: StudyTask[];
}

export interface RescheduleResponse {
  rescheduled_count: number;
  tasks: StudyTask[];
}

export interface DailyActivityPoint {
  date: string;
  study_minutes: number;
  flashcards_reviewed: number;
  quizzes_completed: number;
  tasks_completed: number;
  avg_quiz_score: number | null;
}

export interface AnalyticsOverview {
  total_study_minutes_30d: number;
  study_hours_30d: number;
  current_streak_days: number;
  documents_processed: number;
  flashcards_reviewed_30d: number;
  quizzes_completed_30d: number;
  average_quiz_score: number | null;
  average_mastery: number;
  open_learning_gaps: number;
  completed_tasks_30d: number;
  daily_series: DailyActivityPoint[];
  concept_mastery_chart: Array<{
    concept_name: string;
    mastery_score: number;
    evidence_count: number;
  }>;
  recent_activities: Array<{
    activity_type: string;
    title: string;
    metric: string;
    occurred_at: string;
  }>;
}
