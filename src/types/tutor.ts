export type TutorMode =
  | "standard"
  | "step_by_step"
  | "eli5"
  | "socratic"
  | "compare";

export interface TutorCitation {
  label?: string;
  document_id: string;
  document_title: string;
  original_filename?: string | null;
  chunk_id: string;
  chunk_index: number;
  page_number?: number | null;
  section_title?: string | null;
  source_version: number;
  excerpt?: string;
  score?: number;
}

export interface TutorMessage {
  id: string;
  conversation_id: string;
  role: "user" | "assistant" | "system" | string;
  content: string;
  citations: TutorCitation[];
  retrieved_chunk_ids: string[];
  model_used: string | null;
  prompt_tokens: number;
  completion_tokens: number;
  created_at: string;
}

export interface ConversationSummary {
  id: string;
  workspace_id: string;
  user_id: string;
  title: string;
  tutor_mode: TutorMode | string;
  custom_instructions: string | null;
  knowledge_context_version: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ConversationDetail extends ConversationSummary {
  messages: TutorMessage[];
}

export const TUTOR_MODES: { value: TutorMode; label: string }[] = [
  { value: "standard", label: "Standard" },
  { value: "step_by_step", label: "Step-by-Step" },
  { value: "eli5", label: "Explain Simply (ELI5)" },
  { value: "socratic", label: "Socratic Tutor" },
  { value: "compare", label: "Compare Concepts" },
];
