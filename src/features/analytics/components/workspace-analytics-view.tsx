"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  BarChart3,
  Clock,
  Flame,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { analyticsService } from "@/services/adaptive-planner.service";

export function WorkspaceAnalyticsView({
  workspaceId,
  workspaceName,
}: {
  workspaceId: string;
  workspaceName?: string;
}) {
  const analyticsQuery = useQuery({
    queryKey: ["analytics", workspaceId, "overview"],
    queryFn: () => analyticsService.getOverview(workspaceId),
  });

  const data = analyticsQuery.data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Learning Analytics {workspaceName ? `— ${workspaceName}` : ""}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          100% real database metrics calculated from your study sessions, FSRS flashcard reviews, quiz attempts, and concept mastery records.
        </p>
      </div>

      {analyticsQuery.isPending ? (
        <div className="grid gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : !data ? null : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Card>
              <CardContent className="py-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Study Hours (30d)</span>
                  <Clock className="h-3.5 w-3.5" />
                </div>
                <p className="mt-1.5 text-2xl font-semibold text-slate-900">
                  {data.study_hours_30d}h
                </p>
                <p className="text-[11px] text-slate-500">
                  {data.total_study_minutes_30d} total min
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="py-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Learning Streak</span>
                  <Flame className="h-3.5 w-3.5 text-amber-500" />
                </div>
                <p className="mt-1.5 text-2xl font-semibold text-slate-900">
                  {data.current_streak_days}d
                </p>
                <p className="text-[11px] text-slate-500">Consecutive active days</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="py-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Avg Quiz Score</span>
                  <BarChart3 className="h-3.5 w-3.5" />
                </div>
                <p className="mt-1.5 text-2xl font-semibold text-slate-900">
                  {data.average_quiz_score !== null ? `${data.average_quiz_score}%` : "—"}
                </p>
                <p className="text-[11px] text-slate-500">
                  {data.quizzes_completed_30d} quiz(zes)
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="py-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Avg Mastery</span>
                  <TrendingUp className="h-3.5 w-3.5" />
                </div>
                <p className="mt-1.5 text-2xl font-semibold text-slate-900">
                  {data.average_mastery}%
                </p>
                <p className="text-[11px] text-slate-500">
                  {data.open_learning_gaps} open gap(s)
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="py-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Reviews &amp; Tasks</span>
                  <Activity className="h-3.5 w-3.5" />
                </div>
                <p className="mt-1.5 text-2xl font-semibold text-slate-900">
                  {data.flashcards_reviewed_30d + data.completed_tasks_30d}
                </p>
                <p className="text-[11px] text-slate-500">
                  {data.flashcards_reviewed_30d} cards · {data.completed_tasks_30d} tasks
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  14-Day Study Minutes Trend
                </CardTitle>
                <CardDescription>
                  Daily real study duration logged across sessions, quizzes, and reviews.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.daily_series}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 11, fill: "#64748b" }}
                        tickFormatter={(val: string) => val.slice(5)}
                      />
                      <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="study_minutes"
                        name="Study Minutes"
                        stroke="#0f172a"
                        fill="#cbd5e1"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Concept Mastery Distribution
                </CardTitle>
                <CardDescription>
                  Current mastery estimates across tracked workspace concepts.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {data.concept_mastery_chart.length === 0 ? (
                  <div className="flex h-64 items-center justify-center text-sm text-slate-500">
                    Complete a quiz or flashcard review to populate mastery analytics.
                  </div>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.concept_mastery_chart}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis
                          dataKey="concept_name"
                          tick={{ fontSize: 11, fill: "#64748b" }}
                        />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#64748b" }} />
                        <Tooltip />
                        <Bar
                          dataKey="mastery_score"
                          name="Mastery %"
                          fill="#1e293b"
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent Learning Activity</CardTitle>
              <CardDescription>Verified events from the last 30 days.</CardDescription>
            </CardHeader>
            <CardContent>
              {data.recent_activities.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No learning activity logged yet in this workspace.
                </p>
              ) : (
                <div className="divide-y divide-slate-200 rounded-lg border border-slate-200">
                  {data.recent_activities.map((item, idx) => (
                    <div
                      key={`${item.activity_type}-${idx}`}
                      className="flex flex-col justify-between gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-medium text-slate-900">{item.title}</p>
                        <p className="text-xs text-slate-500">
                          {new Date(item.occurred_at).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="neutral">{item.activity_type}</Badge>
                        <Badge variant="info">{item.metric}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
