// --- Notes ---

export interface WorkspaceNote {
  id: string;
  workspace_id: string;
  author_id: string | null;
  title: string;
  content_markdown: string;
  tags: string[];
  linked_concept_ids: string[];
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
}

// --- Exam Intelligence ---

export interface ExamBlueprint {
  id: string;
  workspace_id: string;
  title: string;
  description: string | null;
  duration_minutes: number;
  passing_score: number;
  question_count: number;
  topic_weights: Record<string, number>;
  difficulty_distribution: Record<string, number>;
  created_at: string;
}

export interface ExamQuestionPublic {
  id: string;
  order_index: number;
  question_type: string;
  prompt: string;
  options: string[];
  points: number;
  concept_id: string | null;
}

export interface ExamSessionStart {
  session_id: string;
  blueprint_id: string;
  workspace_id: string;
  quiz_id: string;
  title: string;
  status: string;
  duration_minutes: number;
  passing_score: number;
  started_at: string;
  expires_at: string;
  questions: ExamQuestionPublic[];
}

export interface ExamTopicBreakdownItem {
  topic: string;
  correct: number;
  total: number;
  accuracy_pct: number;
}

export interface ExamResult {
  id: string;
  exam_session_id: string;
  workspace_id: string;
  score_earned: number;
  score_possible: number;
  percentage: number;
  passed: boolean;
  readiness_score: number;
  topic_breakdown: ExamTopicBreakdownItem[];
  weak_concepts: string[];
  recommendations: string[];
  created_at: string;
}

export interface ExamSessionSummary {
  id: string;
  blueprint_id: string;
  blueprint_title: string;
  status: string;
  started_at: string;
  expires_at: string;
  submitted_at: string | null;
  time_spent_seconds: number;
  percentage: number | null;
  passed: boolean | null;
  readiness_score: number | null;
}

// --- Studio: Board, Debate, Voice & Podcast, Coding Lab ---

export interface BoardNode {
  id: string;
  label: string;
  node_type: "concept" | "sticky" | "question" | "source";
  x: number;
  y: number;
  notes?: string | null;
}

export interface BoardEdge {
  id: string;
  source: string;
  target: string;
  label: string;
}

export interface StudyBoard {
  id: string;
  workspace_id: string;
  title: string;
  nodes: BoardNode[];
  edges: BoardEdge[];
  created_at: string;
  updated_at: string;
}

export interface StudioCitation {
  document_id?: string;
  document_title?: string;
  page_number?: number | null;
  section_title?: string | null;
  chunk_index?: number;
}

export interface DebateTurn {
  id: string;
  turn_index: number;
  speaker: "user" | "ai" | string;
  content: string;
  citations: StudioCitation[];
  critique_notes: string | null;
  created_at: string;
}

export interface DebateSession {
  id: string;
  workspace_id: string;
  topic: string;
  proposition: string;
  user_stance: "for" | "against" | string;
  status: "active" | "completed" | string;
  rubric_scores: {
    clarity?: number;
    reasoning?: number;
    evidence?: number;
    overall?: number;
    word_count?: number;
  };
  summary_feedback: string | null;
  turns: DebateTurn[];
  created_at: string;
}

export interface AudioSegment {
  speaker: string;
  text: string;
  start_sec: number;
  duration_sec: number;
}

export interface SpeechCapability {
  stt_provider: string;
  tts_provider: string;
  server_audio_enabled: boolean;
  browser_web_speech_recommended: boolean;
  note: string;
}

export interface AudioSession {
  id: string;
  workspace_id: string;
  mode: "voice_tutor" | "podcast" | string;
  title: string;
  source_document_ids: string[];
  transcript_segments: AudioSegment[];
  citations: StudioCitation[];
  duration_seconds: number;
  speech_provider: string;
  speech_capability: SpeechCapability;
  created_at: string;
}

export interface CodingTestCase {
  name: string;
  function: string;
  args: unknown[];
  expected: unknown;
}

export interface CodingChallenge {
  id: string;
  workspace_id: string;
  concept_id: string | null;
  title: string;
  prompt: string;
  language: string;
  difficulty: string;
  starter_code: string;
  test_cases: CodingTestCase[];
  created_at: string;
}

export interface CodingTestCaseResult {
  name: string;
  passed: boolean;
  expected: unknown;
  actual: unknown;
  error: string | null;
}

export interface CodingSubmission {
  id: string;
  challenge_id: string;
  workspace_id: string;
  status: "passed" | "failed" | "blocked" | "timeout" | "error" | string;
  passed_tests: number;
  total_tests: number;
  stdout: string;
  stderr: string;
  test_results: CodingTestCaseResult[];
  execution_ms: number;
  sandbox_provider: string;
  created_at: string;
}

// --- Administration & AI Observability ---

export interface ProviderConfigSummary {
  llm_provider: string;
  llm_model: string;
  embedding_provider: string;
  embedding_model: string;
  stt_provider: string;
  tts_provider: string;
  storage_provider: string;
  sandbox_provider: string;
  openai_configured: boolean;
  gemini_configured: boolean;
  anthropic_configured: boolean;
}

export interface BackgroundJobSummary {
  id: string;
  job_type: string;
  status: string;
  attempts: number;
  error_message: string | null;
  created_at: string;
}

export interface EvaluationRun {
  id: string;
  workspace_id: string;
  triggered_by: string | null;
  eval_type: string;
  status: string;
  sample_count: number;
  metrics: Record<string, unknown>;
  notes: string | null;
  created_at: string;
}

export interface AuditLogItem {
  id: string;
  workspace_id: string | null;
  actor_user_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  metadata_json: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
}

export interface AdminWorkspaceOverview {
  providers: ProviderConfigSummary;
  total_ai_calls: number;
  total_prompt_tokens: number;
  total_completion_tokens: number;
  estimated_cost_usd: number;
  background_jobs: BackgroundJobSummary[];
  recent_evaluations: EvaluationRun[];
  recent_audit_logs: AuditLogItem[];
}
