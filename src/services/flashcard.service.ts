import { apiRequest } from "@/lib/api-client";
import type {
  CardReviewResponse,
  DeckDetail,
  DeckSummary,
  Flashcard,
} from "@/types/learning";

export const flashcardService = {
  listDecks: (workspaceId: string): Promise<DeckSummary[]> =>
    apiRequest<DeckSummary[]>(`/workspaces/${workspaceId}/flashcards/decks`, {
      cache: "no-store",
    }),

  getDeck: (workspaceId: string, deckId: string): Promise<DeckDetail> =>
    apiRequest<DeckDetail>(
      `/workspaces/${workspaceId}/flashcards/decks/${deckId}`,
      { cache: "no-store" },
    ),

  createDeck: (
    workspaceId: string,
    payload: {
      title: string;
      description?: string;
      auto_generate: boolean;
      card_count?: number;
    },
  ): Promise<DeckDetail> =>
    apiRequest<DeckDetail>(`/workspaces/${workspaceId}/flashcards/decks`, {
      method: "POST",
      body: payload,
    }),

  deleteDeck: (workspaceId: string, deckId: string): Promise<void> =>
    apiRequest<void>(`/workspaces/${workspaceId}/flashcards/decks/${deckId}`, {
      method: "DELETE",
    }),

  addCard: (
    workspaceId: string,
    deckId: string,
    payload: { front: string; back: string; hint?: string },
  ): Promise<Flashcard> =>
    apiRequest<Flashcard>(
      `/workspaces/${workspaceId}/flashcards/decks/${deckId}/cards`,
      { method: "POST", body: payload },
    ),

  listDueCards: (workspaceId: string, deckId: string): Promise<Flashcard[]> =>
    apiRequest<Flashcard[]>(
      `/workspaces/${workspaceId}/flashcards/decks/${deckId}/due`,
      { cache: "no-store" },
    ),

  reviewCard: (
    workspaceId: string,
    cardId: string,
    rating: 1 | 2 | 3 | 4,
  ): Promise<CardReviewResponse> =>
    apiRequest<CardReviewResponse>(
      `/workspaces/${workspaceId}/flashcards/cards/${cardId}/review`,
      { method: "POST", body: { rating } },
    ),
};
