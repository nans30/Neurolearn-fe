export type SearchMode = "hybrid" | "vector" | "fulltext";

export interface KnowledgeContext {
  id: string;
  workspace_id: string;
  version: number;
  chunk_count: number;
  concept_count: number;
  embedding_model: string;
  embedding_dimensions: number;
  last_indexed_at: string | null;
}

export interface TopicItem {
  id: string;
  workspace_id: string;
  name: string;
  slug: string;
  description: string | null;
  document_count: number;
}

export interface ConceptNode {
  id: string;
  workspace_id: string;
  topic_id: string | null;
  document_id: string | null;
  name: string;
  slug: string;
  definition: string | null;
  importance_score: number;
  mention_count: number;
  source_chunk_ids: string[];
}

export interface ConceptEdge {
  id: string;
  source_concept_id: string;
  target_concept_id: string;
  relation_type: string;
  weight: number;
  evidence_chunk_id: string | null;
}

export interface KnowledgeOverview {
  context: KnowledgeContext;
  topics: TopicItem[];
  top_concepts: ConceptNode[];
}

export interface KnowledgeGraph {
  context_version: number;
  topics: TopicItem[];
  nodes: ConceptNode[];
  edges: ConceptEdge[];
}

export interface RetrievalScoreBreakdown {
  vector_score: number;
  fulltext_score: number;
  hybrid_score: number;
  rerank_score: number;
}

export interface Citation {
  document_id: string;
  document_title: string;
  original_filename: string | null;
  chunk_id: string;
  chunk_index: number;
  page_number: number | null;
  section_title: string | null;
  source_version: number;
}

export interface KnowledgeSearchHit {
  chunk_id: string;
  content: string;
  excerpt: string;
  citation: Citation;
  scores: RetrievalScoreBreakdown;
}

export interface KnowledgeSearchResponse {
  query: string;
  mode: SearchMode;
  context_version: number;
  total_hits: number;
  latency_ms: number;
  hits: KnowledgeSearchHit[];
}

export interface ReindexResponse {
  documents_indexed: number;
  total_chunks: number;
  total_concepts: number;
  context_version: number;
  embedding_model: string;
}
