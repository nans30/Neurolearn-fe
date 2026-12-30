"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Check,
  Compass,
  RefreshCw,
  TrendingUp,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { adaptiveService } from "@/services/adaptive-planner.service";

export function WorkspaceAdaptiveView({
  workspaceId,
  workspaceName,
}: {
  workspaceId: string;
  workspaceName?: string;
}) {
  const queryClient = useQueryClient();

  const dashQuery = useQuery({
    queryKey: ["adaptive", workspaceId, "dashboard"],
    queryFn: () => adaptiveService.getDashboard(workspaceId),
  });

  const analyzeMutation = useMutation({
    mutationFn: () => adaptiveService.analyze(workspaceId),
    onSuccess: (updated) => {
      queryClient.setQueryData(["adaptive", workspaceId, "dashboard"], updated);
    },
  });

  const recMutation = useMutation({
    mutationFn: ({
      recId,
      status,
    }: {
      recId: string;
      status: "completed" | "dismissed";
    }) => adaptiveService.updateRecommendation(workspaceId, recId, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["adaptive", workspaceId, "dashboard"],
      });
    },
  });

  const data = dashQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Adaptive Mastery &amp; Learning Gaps{" "}
            {workspaceName ? `— ${workspaceName}` : ""}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Deterministic retention decay, gap severity detection, and prerequisite-aware learning paths built from your real assessment evidence.
          </p>
        </div>
        <Button
          type="button"
          disabled={analyzeMutation.isPending}
          onClick={() => analyzeMutation.mutate()}
        >
          <RefreshCw
            className={`h-4 w-4 ${analyzeMutation.isPending ? "animate-spin" : ""}`}
          />
          {analyzeMutation.isPending ? "Analyzing..." : "Run Adaptive Analysis"}
        </Button>
      </div>

      {dashQuery.isPending ? (
        <div className="grid gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : !data ? null : (
        <>
          <div className="grid gap-3 sm:grid-cols-4">
            <Card>
              <CardContent className="py-4">
                <p className="text-xs font-medium text-slate-500">Avg Mastery</p>
                <p className="mt-1 text-2xl font-semibold text-slate-900">
                  {data.average_mastery}%
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="py-4">
                <p className="text-xs font-medium text-slate-500">
                  Estimated Retention
                </p>
                <p className="mt-1 text-2xl font-semibold text-slate-900">
                  {data.average_retention}%
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="py-4">
                <p className="text-xs font-medium text-slate-500">
                  Tracked Concepts
                </p>
                <p className="mt-1 text-2xl font-semibold text-slate-900">
                  {data.tracked_concepts} / {data.total_workspace_concepts}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="py-4">
                <p className="text-xs font-medium text-slate-500">
                  Open Learning Gaps
                </p>
                <p className="mt-1 text-2xl font-semibold text-slate-900">
                  {data.open_gaps_count}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  <CardTitle className="text-base">
                    Detected Learning Gaps
                  </CardTitle>
                </div>
                <CardDescription>
                  Click &ldquo;Run Adaptive Analysis&rdquo; after quizzes or reviews to refresh gap severity.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.gaps.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No open learning gaps detected yet. Upload documents, take a quiz, or run adaptive analysis.
                  </p>
                ) : (
                  data.gaps.map((gap) => (
                    <div
                      key={gap.id}
                      className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900">
                          {gap.concept_name}
                        </p>
                        <Badge
                          variant={
                            gap.severity === "high"
                              ? "danger"
                              : gap.severity === "medium"
                                ? "warning"
                                : "info"
                          }
                        >
                          {gap.severity} severity
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{gap.reason}</p>
                      <p className="mt-2 font-mono text-[11px] text-slate-500">
                        Mastery {Math.round(gap.current_mastery)}% · Retention{" "}
                        {Math.round(gap.retention_estimate)}%
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-slate-600" />
                  <CardTitle className="text-base">
                    Next Best Learning Actions
                  </CardTitle>
                </div>
                <CardDescription>
                  Prioritized by retention urgency and concept importance.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.recommendations.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No pending recommendations. Run analysis to generate personalized actions.
                  </p>
                ) : (
                  data.recommendations.map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-lg border border-slate-200 bg-white p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {rec.title}
                          </p>
                          <p className="mt-1 text-xs text-slate-600">
                            {rec.rationale}
                          </p>
                        </div>
                        <Badge variant="neutral">{rec.estimated_minutes}m</Badge>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <Badge variant="info">{rec.action_type}</Badge>
                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              recMutation.mutate({
                                recId: rec.id,
                                status: "completed",
                              })
                            }
                          >
                            <Check className="h-3.5 w-3.5" />
                            Done
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            aria-label="Dismiss recommendation"
                            onClick={() =>
                              recMutation.mutate({
                                recId: rec.id,
                                status: "dismissed",
                              })
                            }
                          >
                            <X className="h-3.5 w-3.5 text-slate-500" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-slate-600" />
                <CardTitle className="text-base">
                  Dynamic Learning Path
                </CardTitle>
              </div>
              <CardDescription>
                Prerequisite-aware concept sequence ordered from weakest foundations to consolidation.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.learning_path.length === 0 ? (
                <p className="text-sm text-slate-500">
                  All tracked concepts are mastered (≥85%) or no concepts have been extracted yet.
                </p>
              ) : (
                <ol className="space-y-2.5">
                  {data.learning_path.map((step) => (
                    <li
                      key={step.concept_id}
                      className="flex flex-col justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/50 p-3.5 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-start gap-3">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
                          {step.step_number}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {step.concept_name}
                          </p>
                          <p className="text-xs text-slate-500">{step.reason}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="neutral">
                          Mastery {Math.round(step.current_mastery)}%
                        </Badge>
                        <Badge variant="info">{step.recommended_action}</Badge>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
