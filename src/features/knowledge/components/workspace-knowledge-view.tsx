"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  FileText,
  Layers,
  Network,
  RefreshCw,
  Search,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiClientError } from "@/lib/api-client";
import { knowledgeService } from "@/services/knowledge.service";
import type { ConceptNode, SearchMode } from "@/types/knowledge";

function computeRadialPositions(nodes: ConceptNode[]) {
  const width = 640;
  const height = 380;
  const cx = width / 2;
  const cy = height / 2;
  const visible = nodes.slice(0, 18);

  const positions = new Map<string, { x: number; y: number }>();
  if (visible.length === 1 && visible[0]) {
    positions.set(visible[0].id, { x: cx, y: cy });
    return { width, height, visible, positions };
  }

  const innerCount = Math.min(6, visible.length);
  visible.forEach((node, idx) => {
    const isInner = idx < innerCount;
    const ringTotal = isInner ? innerCount : visible.length - innerCount;
    const ringIdx = isInner ? idx : idx - innerCount;
    const radiusX = isInner ? 125 : 245;
    const radiusY = isInner ? 85 : 148;
    const angle = (2 * Math.PI * ringIdx) / Math.max(1, ringTotal) - Math.PI / 2;
    positions.set(node.id, {
      x: cx + Math.cos(angle) * radiusX,
      y: cy + Math.sin(angle) * radiusY,
    });
  });

  return { width, height, visible, positions };
}

export function WorkspaceKnowledgeView({
  workspaceId,
  workspaceName,
  canEdit = true,
}: {
  workspaceId: string;
  workspaceName?: string;
  canEdit?: boolean;
}) {
  const queryClient = useQueryClient();

  const [queryText, setQueryText] = useState("");
  const [mode, setMode] = useState<SearchMode>("hybrid");
  const [selectedConceptId, setSelectedConceptId] = useState<string | null>(null);
  const [reindexNotice, setReindexNotice] = useState<string | null>(null);

  const overviewQuery = useQuery({
    queryKey: ["knowledge", workspaceId, "overview"],
    queryFn: () => knowledgeService.getOverview(workspaceId),
  });

  const graphQuery = useQuery({
    queryKey: ["knowledge", workspaceId, "graph"],
    queryFn: () => knowledgeService.getGraph(workspaceId),
  });

  const searchMutation = useMutation({
    mutationFn: (payload: { query: string; mode: SearchMode }) =>
      knowledgeService.search(workspaceId, { ...payload, top_k: 6 }),
  });

  const reindexMutation = useMutation({
    mutationFn: () => knowledgeService.reindex(workspaceId),
    onSuccess: (res) => {
      setReindexNotice(
        `Reindexed ${res.documents_indexed} document(s) → ${res.total_chunks} chunks, ${res.total_concepts} concepts (v${res.context_version}).`,
      );
      void queryClient.invalidateQueries({ queryKey: ["knowledge", workspaceId] });
    },
  });

  const graphData = graphQuery.data;
  const layout = useMemo(
    () => computeRadialPositions(graphData?.nodes ?? []),
    [graphData?.nodes],
  );

  const activeConcept = useMemo(() => {
    const nodes = graphData?.nodes ?? [];
    if (!nodes.length) return null;
    return nodes.find((n) => n.id === selectedConceptId) ?? nodes[0] ?? null;
  }, [graphData?.nodes, selectedConceptId]);

  const activeConnections = useMemo(() => {
    if (!activeConcept || !graphData) return [];
    const byId = new Map(graphData.nodes.map((n) => [n.id, n]));
    return graphData.edges
      .filter(
        (e) =>
          e.source_concept_id === activeConcept.id ||
          e.target_concept_id === activeConcept.id,
      )
      .map((e) => {
        const otherId =
          e.source_concept_id === activeConcept.id
            ? e.target_concept_id
            : e.source_concept_id;
        return { edge: e, target: byId.get(otherId) };
      })
      .filter((item) => Boolean(item.target));
  }, [activeConcept, graphData]);

  const searchError =
    searchMutation.error instanceof ApiClientError
      ? searchMutation.error.message
      : searchMutation.error?.message;

  const ctx = overviewQuery.data?.context;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Knowledge Engine {workspaceName ? `— ${workspaceName}` : ""}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Workspace-isolated hybrid retrieval (pgvector + PostgreSQL Full-Text Search) with verifiable document citations and concept mapping.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/workspaces/${workspaceId}/documents`}>
            <Button type="button" variant="outline" size="sm">
              <FileText className="h-3.5 w-3.5" />
              Manage Documents
            </Button>
          </Link>
          {canEdit && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={reindexMutation.isPending}
              onClick={() => {
                setReindexNotice(null);
                reindexMutation.mutate();
              }}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${reindexMutation.isPending ? "animate-spin" : ""}`}
              />
              {reindexMutation.isPending ? "Reindexing..." : "Reindex"}
            </Button>
          )}
        </div>
      </div>

      {reindexNotice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {reindexNotice}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-4">
        <Card>
          <CardContent className="py-4">
            <p className="text-xs font-medium text-slate-500">Context Version</p>
            {overviewQuery.isPending ? (
              <Skeleton className="mt-1.5 h-6 w-12" />
            ) : (
              <p className="mt-1 text-xl font-semibold text-slate-900">
                v{ctx?.version ?? 1}
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4">
            <p className="text-xs font-medium text-slate-500">Indexed Chunks</p>
            {overviewQuery.isPending ? (
              <Skeleton className="mt-1.5 h-6 w-14" />
            ) : (
              <p className="mt-1 text-xl font-semibold text-slate-900">
                {ctx?.chunk_count ?? 0}
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4">
            <p className="text-xs font-medium text-slate-500">Extracted Concepts</p>
            {overviewQuery.isPending ? (
              <Skeleton className="mt-1.5 h-6 w-14" />
            ) : (
              <p className="mt-1 text-xl font-semibold text-slate-900">
                {ctx?.concept_count ?? 0}
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4">
            <p className="text-xs font-medium text-slate-500">Embedding Model</p>
            {overviewQuery.isPending ? (
              <Skeleton className="mt-1.5 h-6 w-28" />
            ) : (
              <p className="mt-1 truncate font-mono text-xs font-semibold text-slate-800">
                {ctx?.embedding_model ?? "local-hash-1536"}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-slate-600" />
            <CardTitle>Hybrid Knowledge Retrieval &amp; Citations</CardTitle>
          </div>
          <CardDescription>
            Query only this workspace&apos;s verified document chunks with Reciprocal Rank Fusion and deterministic reranking.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (queryText.trim().length < 2) return;
              searchMutation.mutate({ query: queryText.trim(), mode });
            }}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <Input
              aria-label="Search workspace knowledge"
              placeholder="Ask or search a concept, definition, formula, or topic from your documents..."
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              className="flex-1"
            />
            <Select
              aria-label="Retrieval mode"
              className="sm:w-48"
              value={mode}
              onChange={(e) => setMode(e.target.value as SearchMode)}
            >
              <option value="hybrid">Hybrid (Vector + FTS)</option>
              <option value="vector">Vector (pgvector)</option>
              <option value="fulltext">Full-Text (PostgreSQL)</option>
            </Select>
            <Button
              type="submit"
              disabled={searchMutation.isPending || queryText.trim().length < 2}
            >
              <Search className="h-4 w-4" />
              {searchMutation.isPending ? "Searching..." : "Search"}
            </Button>
          </form>

          {searchError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {searchError}
            </div>
          )}

          {searchMutation.data && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  Found <strong>{searchMutation.data.total_hits}</strong> source chunk(s) using{" "}
                  <strong className="uppercase">{searchMutation.data.mode}</strong> retrieval
                </span>
                <span>
                  Context v{searchMutation.data.context_version} · {searchMutation.data.latency_ms} ms
                </span>
              </div>

              {searchMutation.data.hits.length === 0 ? (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
                  No matching sources found in this workspace for &ldquo;{searchMutation.data.query}&rdquo;.
                </div>
              ) : (
                <div className="space-y-3">
                  {searchMutation.data.hits.map((hit) => (
                    <div
                      key={hit.chunk_id}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="info">
                            <BookOpen className="h-3 w-3" />
                            {hit.citation.document_title}
                          </Badge>
                          {hit.citation.page_number !== null && (
                            <Badge variant="neutral">
                              Page {hit.citation.page_number}
                            </Badge>
                          )}
                          {hit.citation.section_title && (
                            <Badge variant="neutral">
                              {hit.citation.section_title}
                            </Badge>
                          )}
                          <span className="font-mono text-[11px] text-slate-500">
                            Chunk #{hit.citation.chunk_index} · v{hit.citation.source_version}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-600">
                          <span className="rounded bg-white px-1.5 py-0.5 border border-slate-200">
                            Score: {hit.scores.rerank_score.toFixed(3)}
                          </span>
                          <span className="hidden sm:inline text-slate-400">
                            (vec {hit.scores.vector_score.toFixed(2)} · fts {hit.scores.fulltext_score.toFixed(2)})
                          </span>
                        </div>
                      </div>
                      <p className="mt-2.5 text-sm leading-relaxed text-slate-800">
                        {hit.excerpt}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Network className="h-4 w-4 text-slate-600" />
              <CardTitle>Workspace Concept Map</CardTitle>
            </div>
            <CardDescription>
              Click any extracted concept node to inspect its definition and co-occurring relationships.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {graphQuery.isPending ? (
              <Skeleton className="h-80 w-full" />
            ) : layout.visible.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 py-14 text-center">
                <Layers className="h-7 w-7 text-slate-400" />
                <p className="mt-2 text-sm font-medium text-slate-900">
                  No concepts indexed yet
                </p>
                <p className="mt-1 max-w-sm text-xs text-slate-500">
                  Upload and process documents in this workspace to populate the concept graph automatically.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50/60">
                <svg
                  viewBox={`0 0 ${layout.width} ${layout.height}`}
                  className="h-[360px] w-full min-w-[520px]"
                  role="img"
                  aria-label="Workspace concept relationship map"
                >
                  {(graphData?.edges ?? []).map((edge) => {
                    const p1 = layout.positions.get(edge.source_concept_id);
                    const p2 = layout.positions.get(edge.target_concept_id);
                    if (!p1 || !p2) return null;
                    const highlighted =
                      activeConcept &&
                      (edge.source_concept_id === activeConcept.id ||
                        edge.target_concept_id === activeConcept.id);
                    return (
                      <line
                        key={edge.id}
                        x1={p1.x}
                        y1={p1.y}
                        x2={p2.x}
                        y2={p2.y}
                        stroke={highlighted ? "#1d4ed8" : "#cbd5e1"}
                        strokeWidth={highlighted ? 2.2 : 1.2}
                        strokeOpacity={highlighted ? 0.9 : 0.7}
                      />
                    );
                  })}

                  {layout.visible.map((node) => {
                    const pos = layout.positions.get(node.id);
                    if (!pos) return null;
                    const isSelected = activeConcept?.id === node.id;
                    const radius = 14 + Math.round(node.importance_score * 8);
                    return (
                      <g
                        key={node.id}
                        transform={`translate(${pos.x}, ${pos.y})`}
                        onClick={() => setSelectedConceptId(node.id)}
                        className="cursor-pointer"
                      >
                        <circle
                          r={radius}
                          fill={isSelected ? "#0f172a" : "#ffffff"}
                          stroke={isSelected ? "#1d4ed8" : "#475569"}
                          strokeWidth={isSelected ? 2.5 : 1.5}
                        />
                        <text
                          y={radius + 14}
                          textAnchor="middle"
                          className="fill-slate-800 text-[11px] font-medium"
                        >
                          {node.name.length > 20
                            ? `${node.name.slice(0, 18)}…`
                            : node.name}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-slate-600" />
              <CardTitle>Concept Inspector</CardTitle>
            </div>
            <CardDescription>Source-grounded concept details.</CardDescription>
          </CardHeader>
          <CardContent>
            {!activeConcept ? (
              <p className="text-sm text-slate-500">
                Select a concept node to inspect its details.
              </p>
            ) : (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {activeConcept.name}
                  </h3>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <Badge variant="info">
                      Importance {Math.round(activeConcept.importance_score * 100)}%
                    </Badge>
                    <Badge variant="neutral">
                      {activeConcept.mention_count} mention(s)
                    </Badge>
                    <Badge variant="neutral">
                      {activeConcept.source_chunk_ids.length} chunk(s)
                    </Badge>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                  {activeConcept.definition ||
                    "Extracted from workspace headings and recurring terminology. Detailed synthesis will enrich this concept in Phase 4."}
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Related Concepts ({activeConnections.length})
                  </p>
                  {activeConnections.length === 0 ? (
                    <p className="mt-1 text-xs text-slate-500">
                      No direct co-occurrence links yet.
                    </p>
                  ) : (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {activeConnections.map(({ edge, target }) =>
                        target ? (
                          <button
                            key={edge.id}
                            type="button"
                            onClick={() => setSelectedConceptId(target.id)}
                            className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-slate-400 hover:text-slate-900"
                          >
                            {target.name}
                          </button>
                        ) : null,
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
