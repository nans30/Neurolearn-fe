export type WorkspaceCategory =
  | "general"
  | "computer_science"
  | "mathematics"
  | "science"
  | "medicine"
  | "engineering"
  | "business"
  | "language"
  | "exam_prep"
  | "research";

export type WorkspaceColor =
  | "slate"
  | "blue"
  | "emerald"
  | "amber"
  | "rose"
  | "indigo"
  | "teal";

export type WorkspaceRole = "owner" | "editor" | "viewer";
export type AssignableWorkspaceRole = "editor" | "viewer";

export interface Workspace {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  description: string | null;
  category: WorkspaceCategory | string;
  color: WorkspaceColor | string;
  settings: Record<string, unknown>;
  is_archived: boolean;
  current_user_role: WorkspaceRole;
  member_count: number;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceCreatePayload {
  name: string;
  description?: string | null;
  category: WorkspaceCategory;
  color: WorkspaceColor;
  settings?: Record<string, unknown>;
}

export interface WorkspaceUpdatePayload {
  name?: string;
  description?: string | null;
  category?: WorkspaceCategory;
  color?: WorkspaceColor;
  settings?: Record<string, unknown>;
  is_archived?: boolean;
}

export interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id: string;
  email: string;
  full_name: string;
  role: WorkspaceRole;
  joined_at: string;
}

export interface WorkspaceMemberAddPayload {
  email: string;
  role: AssignableWorkspaceRole;
}

export interface WorkspaceActivity {
  id: string;
  workspace_id: string;
  actor_id: string | null;
  actor_name: string | null;
  action: string;
  summary: string;
  details: Record<string, unknown>;
  created_at: string;
}

export const WORKSPACE_CATEGORIES: { value: WorkspaceCategory; label: string }[] = [
  { value: "general", label: "General" },
  { value: "computer_science", label: "Computer Science" },
  { value: "mathematics", label: "Mathematics" },
  { value: "science", label: "Science" },
  { value: "medicine", label: "Medicine" },
  { value: "engineering", label: "Engineering" },
  { value: "business", label: "Business" },
  { value: "language", label: "Language" },
  { value: "exam_prep", label: "Exam Prep" },
  { value: "research", label: "Research" },
];

export const WORKSPACE_COLORS: { value: WorkspaceColor; label: string; dotClass: string }[] = [
  { value: "slate", label: "Slate", dotClass: "bg-slate-600" },
  { value: "blue", label: "Blue", dotClass: "bg-blue-600" },
  { value: "emerald", label: "Emerald", dotClass: "bg-emerald-600" },
  { value: "amber", label: "Amber", dotClass: "bg-amber-500" },
  { value: "rose", label: "Rose", dotClass: "bg-rose-600" },
  { value: "indigo", label: "Indigo", dotClass: "bg-indigo-600" },
  { value: "teal", label: "Teal", dotClass: "bg-teal-600" },
];
