import { apiRequest } from "@/lib/api-client";
import type {
  AuthResponse,
  LoginPayload,
  MessageResponse,
  RegisterPayload,
  UserWithProfile,
} from "@/types/auth";

export const authService = {
  register: (payload: RegisterPayload): Promise<AuthResponse> =>
    apiRequest<AuthResponse>("/auth/register", {
      method: "POST",
      body: payload,
      skipAuth: true,
    }),

  login: (payload: LoginPayload): Promise<AuthResponse> =>
    apiRequest<AuthResponse>("/auth/login", {
      method: "POST",
      body: payload,
      skipAuth: true,
    }),

  logout: (refreshToken: string): Promise<MessageResponse> =>
    apiRequest<MessageResponse>("/auth/logout", {
      method: "POST",
      body: { refresh_token: refreshToken },
      skipAuth: true,
    }),

  forgotPassword: (email: string): Promise<MessageResponse> =>
    apiRequest<MessageResponse>("/auth/forgot-password", {
      method: "POST",
      body: { email },
      skipAuth: true,
    }),

  getMe: (): Promise<UserWithProfile> =>
    apiRequest<UserWithProfile>("/auth/me", { cache: "no-store" }),
};
