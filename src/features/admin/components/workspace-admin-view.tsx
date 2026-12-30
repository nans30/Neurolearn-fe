"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, Cpu, Play, ShieldCheck } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { adminService } from "@/services/phase8.service";

export function WorkspaceAdminView({
  workspaceId,
  workspaceName,
}: {
  workspaceId: string;
  workspaceName?: string;
}) {
  const queryClient = useQueryClient();
  const [evalType, setEvalType] = useState<
    "rag_groundedness" | "tutor_citation_rate" | "mastery_coverage"
  >("rag_groundedness");

  const overviewQuery = useQuery({
    queryKey: ["admin", workspaceId, "overview"],
    queryFn: () => adminService.getOverview(workspaceId),
  });

  const evalMutation = useMutation({
    mutationFn: () =>
      adminService.runEvaluation(workspaceId, {
        eval_type: evalType,
        notes: "Triggered from AI Ops & Audit console",
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", workspaceId, "overview"] });
    },
  });

  if (overviewQuery.isPending) return <Skeleton className="h-72 w-full" />;
  const data = overviewQuery.data;
  if (!data) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-slate-500">
          Owner or Editor role is required to access AI Ops &amp; Audit metrics.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            AI Infrastructure, Evaluations &amp; Audit
          </h1>
          <p className="text-sm text-slate-600">
            Live provider configuration, token telemetry, background jobs, and quality
            evaluations{workspaceName ? ` · ${workspaceName}` : ""}.
          </p>
        </div>
        <Badge variant="info">
          <ShieldCheck className="mr-1 h-3.5 w-3.5" />
          Observability
        </Badge>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total AI Calls</CardDescription>
            <CardTitle className="text-2xl">{data.total_ai_calls}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Prompt Tokens</CardDescription>
            <CardTitle className="text-2xl">{data.total_prompt_tokens}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Completion Tokens</CardDescription>
            <CardTitle className="text-2xl">{data.total_completion_tokens}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Estimated Cost (USD)</CardDescription>
            <CardTitle className="text-2xl">${data.estimated_cost_usd.toFixed(4)}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Cpu className="h-4 w-4" />
            Active Provider Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-200 p-3">
            <p className="text-xs text-slate-500">LLM</p>
            <p className="font-semibold">{data.providers.llm_provider}</p>
            <p className="truncate text-xs text-slate-500">{data.providers.llm_model}</p>
          </div>
          <div className="rounded-lg border border-slate-200 p-3">
            <p className="text-xs text-slate-500">Embeddings</p>
            <p className="font-semibold">{data.providers.embedding_provider}</p>
            <p className="truncate text-xs text-slate-500">{data.providers.embedding_model}</p>
          </div>
          <div className="rounded-lg border border-slate-200 p-3">
            <p className="text-xs text-slate-500">Speech (STT / TTS)</p>
            <p className="font-semibold">
              {data.providers.stt_provider} / {data.providers.tts_provider}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 p-3">
            <p className="text-xs text-slate-500">Storage &amp; Sandbox</p>
            <p className="font-semibold">
              {data.providers.storage_provider} · {data.providers.sandbox_provider}
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="h-4 w-4" />
              Deterministic Quality Evaluations
            </CardTitle>
            <CardDescription>
              Measure real RAG embedding coverage, Tutor citation rate, and Mastery coverage.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Select
                value={evalType}
                onChange={(e) =>
                  setEvalType(
                    e.target.value as
                      | "rag_groundedness"
                      | "tutor_citation_rate"
                      | "mastery_coverage",
                  )
                }
              >
                <option value="rag_groundedness">RAG Groundedness &amp; Embedding Coverage</option>
                <option value="tutor_citation_rate">Tutor Citation Rate</option>
                <option value="mastery_coverage">Concept Mastery Coverage</option>
              </Select>
              <Button
                type="button"
                disabled={evalMutation.isPending}
                onClick={() => evalMutation.mutate()}
              >
                <Play className="mr-1 h-3.5 w-3.5" />
                Run
              </Button>
            </div>
            <div className="space-y-2">
              {data.recent_evaluations.length === 0 ? (
                <p className="text-sm text-slate-500">No evaluation runs yet.</p>
              ) : (
                data.recent_evaluations.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-lg border border-slate-200 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900">{ev.eval_type}</span>
                      <Badge variant="neutral">{ev.sample_count} samples</Badge>
                    </div>
                    <pre className="mt-2 overflow-x-auto rounded bg-slate-50 p-2 text-[11px] text-slate-700">
                      {JSON.stringify(ev.metrics, null, 2)}
                    </pre>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Audit Trail &amp; Background Jobs</CardTitle>
            <CardDescription>Security &amp; operational events persisted in DB.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Audit Logs ({data.recent_audit_logs.length})
              </p>
              {data.recent_audit_logs.length === 0 ? (
                <p className="text-sm text-slate-500">No audit entries recorded yet.</p>
              ) : (
                data.recent_audit_logs.slice(0, 8).map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between gap-2 rounded-md border border-slate-200 px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-slate-900">{log.action}</span>
                    <span className="text-slate-500">{log.resource_type}</span>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Background Jobs ({data.background_jobs.length})
              </p>
              {data.background_jobs.length === 0 ? (
                <p className="text-sm text-slate-500">No background jobs yet.</p>
              ) : (
                data.background_jobs.slice(0, 6).map((job) => (
                  <div
                    key={job.id}
                    className="flex items-center justify-between gap-2 rounded-md border border-slate-200 px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-slate-900">{job.job_type}</span>
                    <Badge
                      variant={
                        job.status === "completed"
                          ? "success"
                          : job.status === "failed"
                            ? "danger"
                            : "neutral"
                      }
                    >
                      {job.status} (try {job.attempts})
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
