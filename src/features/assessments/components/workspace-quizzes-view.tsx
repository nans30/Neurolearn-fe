"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  ClipboardCheck,
  Play,
  Sparkles,
  Trash2,
  TrendingUp,
  XCircle,
} from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ApiClientError } from "@/lib/api-client";
import { assessmentService } from "@/services/assessment.service";
import type { AttemptResult, QuizDetail } from "@/types/learning";

export function WorkspaceQuizzesView({
  workspaceId,
  workspaceName,
  canEdit = true,
}: {
  workspaceId: string;
  workspaceName?: string;
  canEdit?: boolean;
}) {
  const queryClient = useQueryClient();

  const [quizTitle, setQuizTitle] = useState("");
  const [questionCount, setQuestionCount] = useState(5);
  const [activeQuiz, setActiveQuiz] = useState<QuizDetail | null>(null);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [startedAtMs, setStartedAtMs] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<AttemptResult | null>(null);

  const quizzesQuery = useQuery({
    queryKey: ["quizzes", workspaceId],
    queryFn: () => assessmentService.listQuizzes(workspaceId),
  });

  const masteryQuery = useQuery({
    queryKey: ["mastery", workspaceId],
    queryFn: () => assessmentService.getMastery(workspaceId),
  });

  const createQuizMutation = useMutation({
    mutationFn: () =>
      assessmentService.createQuiz(workspaceId, {
        title: quizTitle.trim(),
        auto_generate: true,
        question_count: questionCount,
      }),
    onSuccess: () => {
      setQuizTitle("");
      void queryClient.invalidateQueries({ queryKey: ["quizzes", workspaceId] });
    },
  });

  const startAttemptMutation = useMutation({
    mutationFn: async (quizId: string) => {
      const [quizDetail, attempt] = await Promise.all([
        assessmentService.getQuiz(workspaceId, quizId),
        assessmentService.startAttempt(workspaceId, quizId),
      ]);
      return { quizDetail, attempt };
    },
    onSuccess: ({ quizDetail, attempt }) => {
      setActiveQuiz(quizDetail);
      setAttemptId(attempt.id);
      setStartedAtMs(Date.now());
      setAnswers({});
      setResult(null);
    },
  });

  const submitMutation = useMutation({
    mutationFn: () => {
      const elapsed = Math.max(1, Math.round((Date.now() - startedAtMs) / 1000));
      return assessmentService.submitAttempt(workspaceId, attemptId!, {
        time_spent_seconds: elapsed,
        answers: (activeQuiz?.questions ?? []).map((q) => ({
          question_id: q.id,
          answer: answers[q.id] ?? "",
        })),
      });
    },
    onSuccess: (graded) => {
      setResult(graded);
      setAttemptId(null);
      void queryClient.invalidateQueries({ queryKey: ["mastery", workspaceId] });
    },
  });

  const deleteQuizMutation = useMutation({
    mutationFn: (quizId: string) => assessmentService.deleteQuiz(workspaceId, quizId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["quizzes", workspaceId] });
    },
  });

  const createError =
    createQuizMutation.error instanceof ApiClientError
      ? createQuizMutation.error.message
      : createQuizMutation.error?.message;

  const mastery = masteryQuery.data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Quizzes &amp; Mastery Assessment{" "}
          {workspaceName ? `— ${workspaceName}` : ""}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Objective questions are graded deterministically, finalized attempts are immutable, and every submission feeds your Concept Mastery profile.
        </p>
      </div>

      {mastery && mastery.tracked_concepts > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-slate-600" />
                <CardTitle className="text-base">
                  Evidence-Based Concept Mastery
                </CardTitle>
              </div>
              <Badge variant="info">
                Avg Mastery: {mastery.average_mastery}% ({mastery.tracked_concepts} concepts)
              </Badge>
            </div>
            <CardDescription>
              Estimated from actual quiz scores and FSRS flashcard recall history.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {mastery.concepts.slice(0, 6).map((item) => (
              <div
                key={item.concept_id}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {item.concept_name}
                  </p>
                  <Badge
                    variant={
                      item.mastery_score >= 75
                        ? "success"
                        : item.mastery_score >= 50
                          ? "warning"
                          : "danger"
                    }
                  >
                    {Math.round(item.mastery_score)}%
                  </Badge>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full bg-slate-900"
                    style={{ width: `${Math.round(item.mastery_score)}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Evidence: {item.evidence_count} · Quiz {item.quiz_correct_count}/{item.quiz_total_count} · Cards {item.flashcard_success_count}/{item.flashcard_total_count}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {canEdit && !attemptId && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Generate Concept-Grounded Quiz
            </CardTitle>
            <CardDescription>
              Creates multiple-choice and rubric-scored short-answer questions linked directly to your workspace concepts.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {createError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {createError}
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (quizTitle.trim().length < 2) return;
                createQuizMutation.mutate();
              }}
              className="flex flex-col gap-3 sm:flex-row sm:items-end"
            >
              <div className="flex-1 space-y-1">
                <Label htmlFor="quiz-title">Quiz title</Label>
                <Input
                  id="quiz-title"
                  placeholder="e.g. Week 2 Concept Check"
                  value={quizTitle}
                  onChange={(e) => setQuizTitle(e.target.value)}
                />
              </div>
              <div className="w-28 space-y-1">
                <Label htmlFor="quiz-qcount">Questions</Label>
                <Input
                  id="quiz-qcount"
                  type="number"
                  min={1}
                  max={20}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value) || 5)}
                />
              </div>
              <Button
                type="submit"
                disabled={createQuizMutation.isPending || quizTitle.trim().length < 2}
              >
                <Sparkles className="h-4 w-4" />
                {createQuizMutation.isPending ? "Generating..." : "Create Quiz"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {attemptId && activeQuiz ? (
        <Card>
          <CardHeader>
            <CardTitle>{activeQuiz.title}</CardTitle>
            <CardDescription>
              Answer all {activeQuiz.questions.length} questions, then submit to finalize and grade.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {activeQuiz.questions.map((q, idx) => (
              <div
                key={q.id}
                className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    Q{idx + 1}. {q.prompt}
                  </p>
                  <Badge variant="neutral">{q.points} pt</Badge>
                </div>

                {q.options.length > 0 ? (
                  <div className="space-y-2">
                    {q.options.map((opt) => (
                      <label
                        key={opt}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors ${
                          answers[q.id] === opt
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          value={opt}
                          checked={answers[q.id] === opt}
                          onChange={() =>
                            setAnswers((prev) => ({ ...prev, [q.id]: opt }))
                          }
                          className="sr-only"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <Textarea
                    rows={3}
                    placeholder="Write your concise explanation..."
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
                onClick={() => {
                  setAttemptId(null);
                  setActiveQuiz(null);
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={submitMutation.isPending}
                onClick={() => submitMutation.mutate()}
              >
                {submitMutation.isPending ? "Grading..." : "Submit & Finalize"}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : result ? (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Assessment Report — {result.percentage}%</CardTitle>
                <CardDescription>
                  Score: {result.score_earned}/{result.score_possible} ·{" "}
                  {result.mastery_updates} concept mastery estimate(s) updated · Finalized &amp; immutable
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setResult(null);
                  setActiveQuiz(null);
                }}
              >
                Back to Quizzes
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {result.answers.map((ans, idx) => (
              <div
                key={ans.question_id}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium text-slate-900">
                    Q{idx + 1}. {ans.prompt}
                  </p>
                  <Badge variant={ans.is_correct ? "success" : "danger"}>
                    {ans.is_correct ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <XCircle className="h-3 w-3" />
                    )}
                    {ans.points_earned}/{ans.points_possible}
                  </Badge>
                </div>
                <p className="mt-2 text-xs text-slate-600">
                  <strong>Your answer:</strong> {String(ans.submitted_answer || "(empty)")}
                </p>
                {ans.feedback && (
                  <p className="mt-1 text-xs text-slate-700">{ans.feedback}</p>
                )}
                {ans.explanation && (
                  <p className="mt-1 text-xs text-slate-500">
                    <strong>Explanation:</strong> {ans.explanation}
                  </p>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {quizzesQuery.isPending ? (
            <Skeleton className="h-32 w-full" />
          ) : (quizzesQuery.data?.length ?? 0) === 0 ? (
            <Card className="md:col-span-2">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <ClipboardCheck className="h-8 w-8 text-slate-400" />
                <p className="mt-3 text-base font-semibold text-slate-900">
                  No quizzes yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Generate your first quiz above from your workspace concepts to start measuring mastery.
                </p>
              </CardContent>
            </Card>
          ) : (
            quizzesQuery.data?.map((quiz) => (
              <Card key={quiz.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle>{quiz.title}</CardTitle>
                    <Badge variant="neutral">{quiz.question_count} Qs</Badge>
                  </div>
                  <CardDescription>
                    Context v{quiz.knowledge_context_version}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-between gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={startAttemptMutation.isPending}
                    onClick={() => startAttemptMutation.mutate(quiz.id)}
                  >
                    <Play className="h-3.5 w-3.5" />
                    Take Quiz
                  </Button>
                  {canEdit && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${quiz.title}`}
                      onClick={() => deleteQuizMutation.mutate(quiz.id)}
                    >
                      <Trash2 className="h-4 w-4 text-slate-500 hover:text-red-600" />
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
}
