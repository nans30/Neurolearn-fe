"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Layers,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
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
import { flashcardService } from "@/services/flashcard.service";

export function WorkspaceFlashcardsView({
  workspaceId,
  workspaceName,
  canEdit = true,
}: {
  workspaceId: string;
  workspaceName?: string;
  canEdit?: boolean;
}) {
  const queryClient = useQueryClient();

  const [deckTitle, setDeckTitle] = useState("");
  const [autoGenerate, setAutoGenerate] = useState(true);
  const [cardCount, setCardCount] = useState(6);
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);
  const [showBack, setShowBack] = useState(false);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);
  const [newFront, setNewFront] = useState("");
  const [newBack, setNewBack] = useState("");

  const decksQuery = useQuery({
    queryKey: ["flashcards", workspaceId, "decks"],
    queryFn: () => flashcardService.listDecks(workspaceId),
  });

  const decks = decksQuery.data ?? [];
  const activeDeckId =
    selectedDeckId && decks.some((d) => d.id === selectedDeckId)
      ? selectedDeckId
      : (decks[0]?.id ?? null);

  const dueQuery = useQuery({
    queryKey: ["flashcards", workspaceId, "due", activeDeckId],
    queryFn: () => flashcardService.listDueCards(workspaceId, activeDeckId!),
    enabled: Boolean(activeDeckId),
  });

  const createDeckMutation = useMutation({
    mutationFn: () =>
      flashcardService.createDeck(workspaceId, {
        title: deckTitle.trim(),
        auto_generate: autoGenerate,
        card_count: cardCount,
      }),
    onSuccess: (created) => {
      setDeckTitle("");
      setSelectedDeckId(created.id);
      setShowBack(false);
      void queryClient.invalidateQueries({ queryKey: ["flashcards", workspaceId] });
    },
  });

  const addCardMutation = useMutation({
    mutationFn: () =>
      flashcardService.addCard(workspaceId, activeDeckId!, {
        front: newFront.trim(),
        back: newBack.trim(),
      }),
    onSuccess: () => {
      setNewFront("");
      setNewBack("");
      void queryClient.invalidateQueries({ queryKey: ["flashcards", workspaceId] });
    },
  });

  const reviewMutation = useMutation({
    mutationFn: ({ cardId, rating }: { cardId: string; rating: 1 | 2 | 3 | 4 }) =>
      flashcardService.reviewCard(workspaceId, cardId, rating),
    onSuccess: (res) => {
      setShowBack(false);
      setLastFeedback(
        `Scheduled next review in ${res.scheduled_days} day(s) · Stability ${res.card.stability.toFixed(2)} · State: ${res.card.state}${res.mastery_updated ? " · Concept mastery updated" : ""}`,
      );
      void queryClient.invalidateQueries({ queryKey: ["flashcards", workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ["mastery", workspaceId] });
    },
  });

  const deleteDeckMutation = useMutation({
    mutationFn: (deckId: string) => flashcardService.deleteDeck(workspaceId, deckId),
    onSuccess: (_, id) => {
      if (selectedDeckId === id) setSelectedDeckId(null);
      void queryClient.invalidateQueries({ queryKey: ["flashcards", workspaceId] });
    },
  });

  const dueCards = dueQuery.data ?? [];
  const currentCard = dueCards[0] ?? null;

  const createError =
    createDeckMutation.error instanceof ApiClientError
      ? createDeckMutation.error.message
      : createDeckMutation.error?.message;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Flashcards &amp; FSRS Spaced Repetition{" "}
          {workspaceName ? `— ${workspaceName}` : ""}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Active recall scheduled deterministically with FSRS-4.5. Every review logs history and updates concept mastery.
        </p>
      </div>

      {canEdit && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Create Flashcard Deck</CardTitle>
            <CardDescription>
              Build an empty deck for manual cards or auto-populate directly from extracted workspace concepts.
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
                if (deckTitle.trim().length < 2) return;
                createDeckMutation.mutate();
              }}
              className="flex flex-col gap-3 sm:flex-row sm:items-end"
            >
              <div className="flex-1 space-y-1">
                <Label htmlFor="deck-title">Deck title</Label>
                <Input
                  id="deck-title"
                  placeholder="e.g. Algorithms Core Concepts"
                  value={deckTitle}
                  onChange={(e) => setDeckTitle(e.target.value)}
                />
              </div>
              <label className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={autoGenerate}
                  onChange={(e) => setAutoGenerate(e.target.checked)}
                />
                Auto-generate from concepts
              </label>
              {autoGenerate && (
                <div className="w-24 space-y-1">
                  <Label htmlFor="deck-count">Cards</Label>
                  <Input
                    id="deck-count"
                    type="number"
                    min={1}
                    max={20}
                    value={cardCount}
                    onChange={(e) => setCardCount(Number(e.target.value) || 6)}
                  />
                </div>
              )}
              <Button
                type="submit"
                disabled={createDeckMutation.isPending || deckTitle.trim().length < 2}
              >
                <Sparkles className="h-4 w-4" />
                {createDeckMutation.isPending ? "Creating..." : "Create Deck"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-sm">Decks ({decks.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {decksQuery.isPending ? (
              <Skeleton className="h-20 w-full" />
            ) : decks.length === 0 ? (
              <p className="text-xs text-slate-500">
                No decks yet. Create one above to begin FSRS practice.
              </p>
            ) : (
              decks.map((deck) => (
                <div
                  key={deck.id}
                  className={`flex items-center justify-between gap-2 rounded-lg border p-3 transition-colors ${
                    activeDeckId === deck.id
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  <button
                    type="button"
                    className="min-w-0 flex-1 text-left"
                    onClick={() => {
                      setSelectedDeckId(deck.id);
                      setShowBack(false);
                      setLastFeedback(null);
                    }}
                  >
                    <p className="truncate text-sm font-medium">{deck.title}</p>
                    <p
                      className={`mt-1 text-xs ${
                        activeDeckId === deck.id ? "text-slate-300" : "text-slate-500"
                      }`}
                    >
                      {deck.due_cards} due / {deck.total_cards} total
                    </p>
                  </button>
                  {canEdit && (
                    <button
                      type="button"
                      aria-label={`Delete ${deck.title}`}
                      onClick={() => deleteDeckMutation.mutate(deck.id)}
                      className="opacity-70 hover:opacity-100"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-slate-600" />
                  <CardTitle className="text-base">FSRS Study Session</CardTitle>
                </div>
                {activeDeckId && (
                  <Badge variant={dueCards.length > 0 ? "info" : "success"}>
                    {dueCards.length} due now
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {lastFeedback && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                  {lastFeedback}
                </div>
              )}

              {!activeDeckId ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  Select or create a flashcard deck to start reviewing.
                </p>
              ) : dueQuery.isPending ? (
                <Skeleton className="h-48 w-full" />
              ) : !currentCard ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <CheckCircle2 className="h-8 w-8 text-emerald-600" />
                  <p className="mt-3 text-base font-semibold text-slate-900">
                    All due cards reviewed!
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    FSRS has scheduled upcoming intervals based on your recall stability.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="min-h-[180px] rounded-xl border border-slate-200 bg-slate-50/70 p-6">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <Badge variant="neutral">{currentCard.state}</Badge>
                      <span>
                        Reps: {currentCard.reps} · Stability:{" "}
                        {currentCard.stability.toFixed(1)}
                      </span>
                    </div>
                    <p className="mt-4 text-base font-medium text-slate-900">
                      {currentCard.front}
                    </p>
                    {showBack && (
                      <div className="mt-4 border-t border-slate-200 pt-4 text-sm leading-relaxed text-slate-700">
                        {currentCard.back}
                      </div>
                    )}
                  </div>

                  {!showBack ? (
                    <Button
                      type="button"
                      className="w-full"
                      onClick={() => setShowBack(true)}
                    >
                      <RotateCcw className="h-4 w-4" />
                      Flip Card &amp; Reveal Answer
                    </Button>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {(
                        [
                          { rating: 1, label: "Again", sub: "10m" },
                          { rating: 2, label: "Hard", sub: "Shorter" },
                          { rating: 3, label: "Good", sub: "Target" },
                          { rating: 4, label: "Easy", sub: "Longer" },
                        ] as const
                      ).map((opt) => (
                        <Button
                          key={opt.rating}
                          type="button"
                          variant={opt.rating === 3 ? "default" : "outline"}
                          disabled={reviewMutation.isPending}
                          onClick={() =>
                            reviewMutation.mutate({
                              cardId: currentCard.id,
                              rating: opt.rating,
                            })
                          }
                          className="h-auto flex-col py-2.5"
                        >
                          <span className="text-sm font-semibold">{opt.label}</span>
                          <span className="text-[11px] opacity-75">{opt.sub}</span>
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {activeDeckId && canEdit && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Add Manual Card</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (newFront.trim().length < 2 || newBack.trim().length < 2) return;
                    addCardMutation.mutate();
                  }}
                  className="space-y-3"
                >
                  <div className="space-y-1">
                    <Label htmlFor="card-front">Front (question / prompt)</Label>
                    <Input
                      id="card-front"
                      value={newFront}
                      onChange={(e) => setNewFront(e.target.value)}
                      placeholder="What is the time complexity of Binary Search?"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="card-back">Back (answer / explanation)</Label>
                    <Textarea
                      id="card-back"
                      rows={3}
                      value={newBack}
                      onChange={(e) => setNewBack(e.target.value)}
                      placeholder="O(log n) because each step halves the sorted search space."
                    />
                  </div>
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      variant="outline"
                      size="sm"
                      disabled={addCardMutation.isPending}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Card
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
