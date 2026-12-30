import { apiRequest } from "@/lib/api-client";
import type { ProfileUpdatePayload, UserWithProfile } from "@/types/auth";

export const userService = {
  getProfile: (): Promise<UserWithProfile> =>
    apiRequest<UserWithProfile>("/users/me/profile", { cache: "no-store" }),

  updateProfile: (payload: ProfileUpdatePayload): Promise<UserWithProfile> =>
    apiRequest<UserWithProfile>("/users/me/profile", {
      method: "PATCH",
      body: payload,
    }),
};
