export type LearningStyle =
  | "visual"
  | "conceptual"
  | "practice_heavy"
  | "balanced"
  | "socratic";

export interface Profile {
  id: string;
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  timezone: string;
  preferred_language: string;
  learning_style: LearningStyle | string;
  daily_study_minutes: number;
  learning_preferences: Record<string, unknown>;
  settings: Record<string, unknown>;
  updated_at: string;
}

export interface UserWithProfile {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  is_verified: boolean;
  last_login_at: string | null;
  created_at: string;
  profile: Profile | null;
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export interface AuthResponse {
  user: UserWithProfile;
  tokens: TokenPair;
}

export interface MessageResponse {
  message: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  full_name: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface ProfileUpdatePayload {
  full_name?: string;
  display_name?: string | null;
  bio?: string | null;
  timezone?: string;
  preferred_language?: string;
  learning_style?: LearningStyle;
  daily_study_minutes?: number;
  learning_preferences?: Record<string, unknown>;
  settings?: Record<string, unknown>;
}
