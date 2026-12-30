export interface Flashcard {
  id: string;
  deck_id: string;
  workspace_id: string;
  concept_id: string | null;
  front: string;
  back: string;
  hint: string | null;
  source_citation: Record<string, unknown>;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  reps: number;
  lapses: number;
  state: "new" | "learning" | "review" | "relearning" | string;
  due_at: string;
  last_reviewed_at: string | null;
}

export interface DeckSummary {
  id: string;
  workspace_id: string;
  title: string;
  description: string | null;
  total_cards: number;
  due_cards: number;
  created_at: string;
  updated_at: string;
}

export interface DeckDetail extends DeckSummary {
  cards: Flashcard[];
}

export interface CardReviewResponse {
  card: Flashcard;
  review_id: string;
  rating: number;
  scheduled_days: number;
  retrievability: number;
  mastery_updated: boolean;
}

export interface QuizQuestion {
  id: string;
  order_index: number;
  question_type: string;
  prompt: string;
  options: string[];
  concept_id: string | null;
  points: number;
  difficulty: number;
  source_citation: Record<string, unknown>;
}

export interface QuizSummary {
  id: string;
  workspace_id: string;
  title: string;
  description: string | null;
  time_limit_minutes: number | null;
  question_count: number;
  knowledge_context_version: number;
  created_at: string;
}

export interface QuizDetail extends QuizSummary {
  questions: QuizQuestion[];
}

export interface AttemptStart {
  id: string;
  quiz_id: string;
  workspace_id: string;
  status: string;
  started_at: string;
}

export interface GradedAnswer {
  question_id: string;
  prompt: string;
  question_type: string;
  submitted_answer: unknown;
  correct_answer: unknown;
  is_correct: boolean;
  points_earned: number;
  points_possible: number;
  feedback: string | null;
  explanation: string | null;
  grading_method: string;
  concept_id: string | null;
  source_citation: Record<string, unknown>;
}

export interface AttemptResult {
  id: string;
  quiz_id: string;
  workspace_id: string;
  status: string;
  started_at: string;
  submitted_at: string | null;
  score_earned: number;
  score_possible: number;
  percentage: number;
  time_spent_seconds: number;
  mastery_updates: number;
  answers: GradedAnswer[];
}

export interface ConceptMasteryItem {
  concept_id: string;
  concept_name: string;
  mastery_score: number;
  confidence_score: number;
  evidence_count: number;
  quiz_correct_count: number;
  quiz_total_count: number;
  flashcard_success_count: number;
  flashcard_total_count: number;
  last_evidence_at: string | null;
}

export interface MasteryOverview {
  average_mastery: number;
  tracked_concepts: number;
  concepts: ConceptMasteryItem[];
  priority_review: ConceptMasteryItem[];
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
