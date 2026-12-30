export type DocumentSourceType = "file" | "manual_text" | "youtube_url";
export type DocumentStatus =
  | "uploaded"
  | "queued"
  | "processing"
  | "completed"
  | "failed";

export interface BackgroundJob {
  id: string;
  workspace_id: string | null;
  document_id: string | null;
  job_type: string;
  celery_task_id: string | null;
  status: string;
  progress_percent: number;
  attempts: number;
  max_attempts: number;
  error_message: string | null;
  started_at: string | null;
  finished_at: string | null;
  created_at: string;
}

export interface DocumentVersionSummary {
  id: string;
  version_number: number;
  word_count: number;
  char_count: number;
  created_at: string;
}

export interface DocumentItem {
  id: string;
  workspace_id: string;
  uploaded_by: string | null;
  title: string;
  original_filename: string | null;
  source_type: DocumentSourceType | string;
  mime_type: string;
  file_extension: string | null;
  file_size_bytes: number;
  source_url: string | null;
  status: DocumentStatus | string;
  progress_percent: number;
  error_message: string | null;
  page_count: number | null;
  word_count: number;
  current_version: number;
  doc_metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface DocumentDetail extends DocumentItem {
  extracted_text_preview: string | null;
  sections_count: number;
  latest_version: DocumentVersionSummary | null;
  recent_jobs: BackgroundJob[];
}

export interface BatchUploadResponse {
  documents: DocumentItem[];
  skipped_duplicates: string[];
}
