import type { TutorCitation } from "@/types/tutor";

export type MaterialType =
  | "summary"
  | "detailed_notes"
  | "study_guide"
  | "flashcards"
  | "quiz"
  | "key_concepts"
  | "terminology"
  | "practice_questions";

export interface LearningMaterial {
  id: string;
  workspace_id: string;
  generation_id: string | null;
  created_by: string | null;
  material_type: MaterialType | string;
  title: string;
  content_markdown: string;
  structured_data: Record<string, unknown>;
  source_document_ids: string[];
  citations: TutorCitation[];
  knowledge_context_version: number;
  created_at: string;
  updated_at: string;
}

export const MATERIAL_TYPES: { value: MaterialType; label: string }[] = [
  { value: "summary", label: "Summary" },
  { value: "detailed_notes", label: "Detailed Notes" },
  { value: "study_guide", label: "Study Guide" },
  { value: "flashcards", label: "Flashcards Draft" },
  { value: "quiz", label: "Quiz Draft" },
  { value: "key_concepts", label: "Key Concepts" },
  { value: "terminology", label: "Terminology" },
  { value: "practice_questions", label: "Practice Questions" },
];
