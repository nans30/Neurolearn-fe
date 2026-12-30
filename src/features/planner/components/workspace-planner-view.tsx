"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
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
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { plannerService } from "@/services/adaptive-planner.service";
import type { AvailabilitySlot, StudyTask } from "@/types/adaptive-planner";

const WEEKDAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function WorkspacePlannerView({
  workspaceId,
  workspaceName,
}: {
  workspaceId: string;
  workspaceName?: string;
}) {
  const queryClient = useQueryClient();

  const [goalTitle, setGoalTitle] = useState("");
  const [goalDate, setGoalDate] = useState("");
  const [goalPriority, setGoalPriority] = useState<"high" | "medium" | "low">("high");
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const goalsQuery = useQuery({
    queryKey: ["planner", workspaceId, "goals"],
    queryFn: () => plannerService.listGoals(workspaceId),
  });

  const availQuery = useQuery({
    queryKey: ["planner", workspaceId, "availability"],
    queryFn: () => plannerService.getAvailability(workspaceId),
  });

  const tasksQuery = useQuery({
    queryKey: ["planner", workspaceId, "tasks"],
    queryFn: () => plannerService.listTasks(workspaceId),
  });

  useEffect(() => {
    if (availQuery.data) {
      setSlots(availQuery.data);
    }
  }, [availQuery.data]);

  const createGoalMutation = useMutation({
    mutationFn: () =>
      plannerService.createGoal(workspaceId, {
        title: goalTitle.trim(),
        target_date: goalDate || null,
        priority: goalPriority,
      }),
    onSuccess: () => {
      setGoalTitle("");
      setGoalDate("");
      void queryClient.invalidateQueries({ queryKey: ["planner", workspaceId, "goals"] });
    },
  });

  const deleteGoalMutation = useMutation({
    mutationFn: (goalId: string) => plannerService.deleteGoal(workspaceId, goalId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["planner", workspaceId, "goals"] });
    },
  });

  const saveAvailMutation = useMutation({
    mutationFn: () => plannerService.updateAvailability(workspaceId, slots),
    onSuccess: () => {
      setNotice("Weekly availability saved.");
      void queryClient.invalidateQueries({
        queryKey: ["planner", workspaceId, "availability"],
      });
    },
  });

  const generateMutation = useMutation({
    mutationFn: () => plannerService.generateSchedule(workspaceId, 7),
    onSuccess: (res) => {
      setNotice(
        `Deterministically scheduled ${res.tasks_created} task(s) (${res.total_scheduled_minutes} total minutes) from ${res.start_date} to ${res.end_date}.`,
      );
      void queryClient.invalidateQueries({ queryKey: ["planner", workspaceId, "tasks"] });
    },
  });

  const rescheduleMutation = useMutation({
    mutationFn: () => plannerService.rescheduleMissed(workspaceId),
    onSuccess: (res) => {
      setNotice(
        res.rescheduled_count > 0
          ? `Rescheduled ${res.rescheduled_count} overdue task(s) into available slots.`
          : "No missed tasks to reschedule.",
      );
      void queryClient.invalidateQueries({ queryKey: ["planner", workspaceId, "tasks"] });
    },
  });

  const completeMutation = useMutation({
    mutationFn: (taskId: string) => plannerService.completeTask(workspaceId, taskId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["planner", workspaceId, "tasks"] });
      void queryClient.invalidateQueries({ queryKey: ["analytics", workspaceId] });
    },
  });

  // Group tasks by scheduled_date
  const grouped = (tasksQuery.data ?? []).reduce<Record<string, StudyTask[]>>(
    (acc, task) => {
      const list = acc[task.scheduled_date] ?? [];
      list.push(task);
      acc[task.scheduled_date] = list;
      return acc;
    },
    {},
  );
  const sortedDates = Object.keys(grouped).sort();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Intelligent Study Planner{" "}
            {workspaceName ? `— ${workspaceName}` : ""}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Deterministic weekly scheduling packed strictly within your daily availability based on goals, deadlines, FSRS due cards, and learning gaps.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={rescheduleMutation.isPending}
            onClick={() => rescheduleMutation.mutate()}
          >
            <RotateCcw className="h-4 w-4" />
            Reschedule Missed
          </Button>
          <Button
            type="button"
            disabled={generateMutation.isPending}
            onClick={() => generateMutation.mutate()}
          >
            <RefreshCw
              className={`h-4 w-4 ${generateMutation.isPending ? "animate-spin" : ""}`}
            />
            {generateMutation.isPending ? "Scheduling..." : "Generate 7-Day Plan"}
          </Button>
        </div>
      </div>

      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {notice}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Study Goals &amp; Deadlines</CardTitle>
            <CardDescription>
              Deadlines increase priority weights inside the deterministic scheduler.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (goalTitle.trim().length < 2) return;
                createGoalMutation.mutate();
              }}
              className="grid gap-3 sm:grid-cols-3"
            >
              <div className="space-y-1 sm:col-span-3">
                <Label htmlFor="goal-title">Goal title</Label>
                <Input
                  id="goal-title"
                  placeholder="e.g. Master Dynamic Programming before Midterm"
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="goal-date">Deadline</Label>
                <Input
                  id="goal-date"
                  type="date"
                  value={goalDate}
                  onChange={(e) => setGoalDate(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="goal-prio">Priority</Label>
                <Select
                  id="goal-prio"
                  value={goalPriority}
                  onChange={(e) =>
                    setGoalPriority(e.target.value as "high" | "medium" | "low")
                  }
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </Select>
              </div>
              <div className="flex items-end">
                <Button
                  type="submit"
                  className="w-full"
                  disabled={createGoalMutation.isPending || goalTitle.trim().length < 2}
                >
                  <Plus className="h-4 w-4" />
                  Add Goal
                </Button>
              </div>
            </form>

            <div className="space-y-2">
              {(goalsQuery.data ?? []).map((goal) => (
                <div
                  key={goal.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-900">{goal.title}</p>
                    <p className="text-xs text-slate-500">
                      Priority: {goal.priority}
                      {goal.target_date ? ` · Due ${goal.target_date}` : ""}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${goal.title}`}
                    onClick={() => deleteGoalMutation.mutate(goal.id)}
                  >
                    <Trash2 className="h-4 w-4 text-slate-500 hover:text-red-600" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">Weekly Availability</CardTitle>
                <CardDescription>
                  Daily study minutes budget (0 = rest day).
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={saveAvailMutation.isPending}
                onClick={() => saveAvailMutation.mutate()}
              >
                Save Availability
              </Button>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {slots.map((slot, idx) => (
              <div
                key={slot.weekday}
                className="rounded-lg border border-slate-200 bg-slate-50/60 p-2.5"
              >
                <Label
                  htmlFor={`avail-${slot.weekday}`}
                  className="text-xs font-semibold text-slate-700"
                >
                  {WEEKDAY_NAMES[slot.weekday] ?? `Day ${slot.weekday}`}
                </Label>
                <div className="mt-1.5 flex items-center gap-1">
                  <Input
                    id={`avail-${slot.weekday}`}
                    type="number"
                    min={0}
                    max={480}
                    className="h-8 text-xs"
                    value={slot.available_minutes}
                    onChange={(e) => {
                      const minutes = Math.max(0, Number(e.target.value) || 0);
                      setSlots((prev) =>
                        prev.map((s, i) =>
                          i === idx
                            ? { ...s, available_minutes: minutes, is_active: minutes > 0 }
                            : s,
                        ),
                      );
                    }}
                  />
                  <span className="text-[11px] text-slate-500">m</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-slate-600" />
            <CardTitle className="text-base">Scheduled Study Tasks</CardTitle>
          </div>
          <CardDescription>
            Completing tasks logs a real study session and updates your analytics streak.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {tasksQuery.isPending ? (
            <Skeleton className="h-40 w-full" />
          ) : sortedDates.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No scheduled tasks yet. Click &ldquo;Generate 7-Day Plan&rdquo; above to build your deterministic schedule.
            </p>
          ) : (
            <div className="space-y-5">
              {sortedDates.map((day) => (
                <div key={day} className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {day}
                  </p>
                  <div className="space-y-2">
                    {(grouped[day] ?? []).map((task) => (
                      <div
                        key={task.id}
                        className="flex flex-col justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p
                              className={`text-sm font-medium ${
                                task.status === "completed"
                                  ? "text-slate-400 line-through"
                                  : "text-slate-900"
                              }`}
                            >
                              {task.title}
                            </p>
                            <Badge variant="neutral">{task.task_type}</Badge>
                          </div>
                          {task.notes && (
                            <p className="mt-1 text-xs text-slate-500">
                              {task.notes}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                            <Clock className="h-3.5 w-3.5" />
                            {task.estimated_minutes}m
                          </span>
                          {task.status === "completed" ? (
                            <Badge variant="success">
                              <CheckCircle2 className="h-3 w-3" />
                              Done
                            </Badge>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={completeMutation.isPending}
                              onClick={() => completeMutation.mutate(task.id)}
                            >
                              Complete
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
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
