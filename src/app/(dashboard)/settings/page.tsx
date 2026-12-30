"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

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
import { Textarea } from "@/components/ui/textarea";
import { ApiClientError } from "@/lib/api-client";
import { userService } from "@/services/user.service";
import { useAuthStore } from "@/stores/auth-store";
import type { LearningStyle } from "@/types/auth";

const profileSchema = z.object({
  full_name: z.string().min(2, "Full name must be at least 2 characters."),
  display_name: z.string().max(120).optional(),
  bio: z.string().max(1000).optional(),
  timezone: z.string().min(2).max(64),
  preferred_language: z.string().min(2).max(16),
  learning_style: z.enum([
    "visual",
    "conceptual",
    "practice_heavy",
    "balanced",
    "socratic",
  ]),
  daily_study_minutes: z.coerce.number().int().min(10).max(720),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function SettingsPage() {
  const setUser = useAuthStore((s) => s.setUser);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const profileQuery = useQuery({
    queryKey: ["users", "me", "profile"],
    queryFn: userService.getProfile,
  });

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: "",
      display_name: "",
      bio: "",
      timezone: "UTC",
      preferred_language: "en",
      learning_style: "balanced",
      daily_study_minutes: 45,
    },
  });

  useEffect(() => {
    if (profileQuery.data) {
      const u = profileQuery.data;
      form.reset({
        full_name: u.full_name,
        display_name: u.profile?.display_name ?? "",
        bio: u.profile?.bio ?? "",
        timezone: u.profile?.timezone ?? "UTC",
        preferred_language: u.profile?.preferred_language ?? "en",
        learning_style: (u.profile?.learning_style ?? "balanced") as LearningStyle,
        daily_study_minutes: u.profile?.daily_study_minutes ?? 45,
      });
    }
  }, [profileQuery.data, form]);

  const updateMutation = useMutation({
    mutationFn: (values: ProfileFormValues) =>
      userService.updateProfile({
        full_name: values.full_name,
        display_name: values.display_name || null,
        bio: values.bio || null,
        timezone: values.timezone,
        preferred_language: values.preferred_language,
        learning_style: values.learning_style,
        daily_study_minutes: values.daily_study_minutes,
      }),
    onSuccess: (updatedUser) => {
      setUser(updatedUser);
      setSavedNotice("Profile and learning preferences saved.");
    },
  });

  const errorMessage =
    updateMutation.error instanceof ApiClientError
      ? updateMutation.error.message
      : updateMutation.error?.message;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Profile &amp; Learning Preferences
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Your learning style and daily study target guide upcoming AI Tutor explanations and Study Planner schedules.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Personal Profile</CardTitle>
              <CardDescription>
                Account email: {profileQuery.data?.email ?? "Loading..."}
              </CardDescription>
            </div>
            {profileQuery.data && (
              <Badge variant="neutral">{profileQuery.data.role}</Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {profileQuery.isPending ? (
            <div className="space-y-3">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : (
            <form
              onSubmit={form.handleSubmit((values) => {
                setSavedNotice(null);
                updateMutation.mutate(values);
              })}
              className="space-y-4"
            >
              {savedNotice && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                  {savedNotice}
                </div>
              )}
              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                >
                  {errorMessage}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="full_name">Full name</Label>
                  <Input id="full_name" {...form.register("full_name")} />
                  {form.formState.errors.full_name && (
                    <p className="text-xs text-red-600">
                      {form.formState.errors.full_name.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="display_name">Display name</Label>
                  <Input id="display_name" {...form.register("display_name")} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="learning_style">Preferred learning style</Label>
                  <Select id="learning_style" {...form.register("learning_style")}>
                    <option value="balanced">Balanced (concept + practice)</option>
                    <option value="conceptual">Conceptual (deep theory first)</option>
                    <option value="practice_heavy">Practice-heavy (problems &amp; drills)</option>
                    <option value="visual">Visual (structured analogies &amp; diagrams)</option>
                    <option value="socratic">Socratic (guided questions)</option>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="daily_study_minutes">
                    Daily study target (minutes)
                  </Label>
                  <Input
                    id="daily_study_minutes"
                    type="number"
                    min={10}
                    max={720}
                    {...form.register("daily_study_minutes")}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="preferred_language">Preferred language</Label>
                  <Select
                    id="preferred_language"
                    {...form.register("preferred_language")}
                  >
                    <option value="en">English (en)</option>
                    <option value="id">Bahasa Indonesia (id)</option>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="timezone">Timezone</Label>
                  <Input
                    id="timezone"
                    placeholder="Asia/Jakarta"
                    {...form.register("timezone")}
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="bio">Learning bio / goals</Label>
                  <Textarea
                    id="bio"
                    placeholder="What are you currently studying or preparing for?"
                    {...form.register("bio")}
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={updateMutation.isPending}>
                  {updateMutation.isPending ? "Saving..." : "Save Profile"}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
