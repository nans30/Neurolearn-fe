import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { TokenPair, UserWithProfile } from "@/types/auth";

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: UserWithProfile | null;
  activeWorkspaceId: string | null;
  hydrated: boolean;
  setSession: (user: UserWithProfile, tokens: TokenPair) => void;
  setTokens: (tokens: TokenPair) => void;
  setUser: (user: UserWithProfile) => void;
  setActiveWorkspaceId: (workspaceId: string | null) => void;
  clearSession: () => void;
  setHydrated: (hydrated: boolean) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      activeWorkspaceId: null,
      hydrated: false,
      setSession: (user, tokens) =>
        set({
          user,
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token,
        }),
      setTokens: (tokens) =>
        set({
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token,
        }),
      setUser: (user) => set({ user }),
      setActiveWorkspaceId: (activeWorkspaceId) => set({ activeWorkspaceId }),
      clearSession: () =>
        set({
          accessToken: null,
          refreshToken: null,
          user: null,
          activeWorkspaceId: null,
        }),
      setHydrated: (hydrated) => set({ hydrated }),
    }),
    {
      name: "neurolearn-auth-v1",
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        user: state.user,
        activeWorkspaceId: state.activeWorkspaceId,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);
