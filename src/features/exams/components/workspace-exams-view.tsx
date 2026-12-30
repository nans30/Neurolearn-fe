"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Clock,
  GraduationCap,
  Play,
  Plus,
  ShieldAlert,
} from "lucide-react";
import { useEffect, useState } from "react";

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
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { examsService } from "@/services/phase8.service";
import type { ExamResult, ExamSessionStart } from "@/types/phase8";

export function WorkspaceExamsView({
  workspaceId,
  workspaceName,
}: {
  workspaceId: string;
  workspaceName?: string;
}) {
  const queryClient = useQueryClient();

  const [title, setTitle] = useState("Midterm Exam Simulation");
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [passingScore, setPassingScore] = useState(70);
  const [questionCount, setQuestionCount] = useState(5);

  const [activeSession, setActiveSession] = useState<ExamSessionStart | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [startedMs, setStartedMs] = useState<number>(0);
  const [latestResult, setLatestResult] = useState<ExamResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const blueprintsQuery = useQuery({
    queryKey: ["exams", workspaceId, "blueprints"],
    queryFn: () => examsService.listBlueprints(workspaceId),
  });

  const sessionsQuery = useQuery({
    queryKey: ["exams", workspaceId, "sessions"],
    queryFn: () => examsService.listSessions(workspaceId),
  });

  useEffect(() => {
    if (!activeSession) return;
    const expiry = new Date(activeSession.expires_at).getTime();
    const tick = () => {
      const diff = Math.max(0, Math.floor((expiry - Date.now()) / 1000));
      setSecondsLeft(diff);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [activeSession]);

  const createBlueprintMutation = useMutation({
    mutationFn: () =>
      examsService.createBlueprint(workspaceId, {
        title: title.trim(),
        duration_minutes: durationMinutes,
        passing_score: passingScore,
        question_count: questionCount,
      }),
    onSuccess: () => {
      setErrorMsg(null);
      void queryClient.invalidateQueries({ queryKey: ["exams", workspaceId, "blueprints"] });
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : "Failed to create blueprint."),
  });

  const startMutation = useMutation({
    mutationFn: (blueprintId: string) => examsService.startSession(blueprintId),
    onSuccess: (session) => {
      setErrorMsg(null);
      setLatestResult(null);
      setAnswers({});
      setStartedMs(Date.now());
      setActiveSession(session);
      void queryClient.invalidateQueries({ queryKey: ["exams", workspaceId, "sessions"] });
    },
    onError: (err) =>
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Upload & process a document first before starting an exam.",
      ),
  });

  const submitMutation = useMutation({
    mutationFn: () => {
      if (!activeSession) throw new Error("No active exam");
      const elapsed = Math.max(1, Math.round((Date.now() - startedMs) / 1000));
      return examsService.submitSession(activeSession.session_id, {
        answers: activeSession.questions.map((q) => ({
          question_id: q.id,
          submitted_answer: answers[q.id] ?? "",
        })),
        time_spent_seconds: elapsed,
      });
    },
    onSuccess: (res) => {
      setLatestResult(res);
      setActiveSession(null);
      void queryClient.invalidateQueries({ queryKey: ["exams", workspaceId, "sessions"] });
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : "Failed to submit exam."),
  });

  const fmtClock = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Exam Simulator &amp; Readiness
          </h1>
          <p className="text-sm text-slate-600">
            Timed exam blueprints with deterministic grading, readiness scoring, and mastery
            updates{workspaceName ? ` · ${workspaceName}` : ""}.
          </p>
        </div>
        <Badge variant="info">
          <GraduationCap className="mr-1 h-3.5 w-3.5" />
          Exam Intelligence
        </Badge>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {activeSession && (
        <Card className="border-slate-900">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle>{activeSession.title}</CardTitle>
              <CardDescription>
                Passing score: {activeSession.passing_score}% ·{" "}
                {activeSession.questions.length} question(s)
              </CardDescription>
            </div>
            <Badge variant={secondsLeft < 60 ? "danger" : "warning"}>
              <Clock className="mr-1 h-3.5 w-3.5" />
              {fmtClock(secondsLeft)}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-5">
            {activeSession.questions.map((q, idx) => (
              <div key={q.id} className="space-y-2 rounded-lg border border-slate-200 p-4">
                <p className="text-sm font-medium text-slate-900">
                  {idx + 1}. {q.prompt}
                </p>
                {q.options.length > 0 ? (
                  <div className="space-y-1.5">
                    {q.options.map((opt) => (
                      <label
                        key={opt}
                        className="flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50"
                      >
                        <input
                          type="radio"
                          name={`exam-q-${q.id}`}
                          checked={answers[q.id] === opt}
                          onChange={() =>
                            setAnswers((prev) => ({ ...prev, [q.id]: opt }))
                          }
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <Textarea
                    rows={3}
                    placeholder="Type your response based on your workspace materials..."
                    value={answers[q.id] ?? ""}
                    onChange={(e) =>
                      setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                    }
                  />
                )}
              </div>
            ))}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setActiveSession(null)}
              >
                Exit View
              </Button>
              <Button
                type="button"
                disabled={submitMutation.isPending}
                onClick={() => submitMutation.mutate()}
              >
                {submitMutation.isPending ? "Grading..." : "Submit Final Exam"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {latestResult && (
        <Card className="border-emerald-200 bg-emerald-50/40">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              Exam Graded — {latestResult.percentage}% ({latestResult.passed ? "PASSED" : "NEEDS REVIEW"})
            </CardTitle>
            <CardDescription>
              Readiness Score: <strong>{latestResult.readiness_score}%</strong> · Score:{" "}
              {latestResult.score_earned}/{latestResult.score_possible}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              {latestResult.topic_breakdown.map((tb) => (
                <div
                  key={tb.topic}
                  className="rounded-lg border border-slate-200 bg-white p-3 text-sm"
                >
                  <div className="flex items-center justify-between font-medium">
                    <span>{tb.topic}</span>
                    <span>{tb.accuracy_pct}%</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {tb.correct} / {tb.total} correct
                  </p>
                </div>
              ))}
            </div>
            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
              {latestResult.recommendations.map((rec) => (
                <li key={rec}>{rec}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Create Exam Blueprint</CardTitle>
            <CardDescription>
              Configure duration, passing threshold, and question count.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="bp-title">Blueprint Title</Label>
              <Input
                id="bp-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="bp-dur">Duration (min)</Label>
                <Input
                  id="bp-dur"
                  type="number"
                  min={5}
                  max={240}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bp-pass">Pass (%)</Label>
                <Input
                  id="bp-pass"
                  type="number"
                  min={10}
                  max={100}
                  value={passingScore}
                  onChange={(e) => setPassingScore(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bp-q">Questions</Label>
                <Input
                  id="bp-q"
                  type="number"
                  min={1}
                  max={50}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                />
              </div>
            </div>
            <Button
              type="button"
              disabled={!title.trim() || createBlueprintMutation.isPending}
              onClick={() => createBlueprintMutation.mutate()}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Save Blueprint
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Exam Blueprints</CardTitle>
            <CardDescription>Launch a timed simulation from any saved blueprint.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {blueprintsQuery.isPending ? (
              <Skeleton className="h-32 w-full" />
            ) : (blueprintsQuery.data ?? []).length === 0 ? (
              <p className="text-sm text-slate-500">No exam blueprints created yet.</p>
            ) : (
              (blueprintsQuery.data ?? []).map((bp) => (
                <div
                  key={bp.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{bp.title}</p>
                    <p className="text-xs text-slate-500">
                      {bp.question_count} Qs · {bp.duration_minutes} min · Pass {bp.passing_score}%
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    disabled={startMutation.isPending}
                    onClick={() => startMutation.mutate(bp.id)}
                  >
                    <Play className="mr-1 h-3.5 w-3.5" />
                    Start
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Exam History</CardTitle>
          <CardDescription>Finalized exam sessions persisted in PostgreSQL.</CardDescription>
        </CardHeader>
        <CardContent>
          {sessionsQuery.isPending ? (
            <Skeleton className="h-24 w-full" />
          ) : (sessionsQuery.data ?? []).length === 0 ? (
            <p className="text-sm text-slate-500">No exam sessions taken yet.</p>
          ) : (
            <div className="space-y-2">
              {(sessionsQuery.data ?? []).map((s) => (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-900">{s.blueprint_title}</p>
                    <p className="text-xs text-slate-500">
                      Status: {s.status} · Time spent: {s.time_spent_seconds}s
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {s.percentage !== null && (
                      <Badge variant={s.passed ? "success" : "danger"}>
                        {s.percentage}% {s.passed ? "Passed" : "Failed"}
                      </Badge>
                    )}
                    {s.readiness_score !== null && (
                      <Badge variant="neutral">Readiness {s.readiness_score}%</Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
