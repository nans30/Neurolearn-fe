export interface NavItem {
  id: string;
  label: string;
  phase: string;
  active?: boolean;
}

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { id: "foundation", label: "System Foundation", phase: "Phase 0", active: true },
  { id: "workspaces", label: "Workspaces", phase: "Phase 1" },
  { id: "documents", label: "Documents", phase: "Phase 2" },
  { id: "knowledge", label: "Knowledge Map", phase: "Phase 3" },
  { id: "tutor", label: "AI Tutor", phase: "Phase 4" },
  { id: "materials", label: "Learning Materials", phase: "Phase 4" },
  { id: "flashcards", label: "Flashcards", phase: "Phase 5" },
  { id: "quizzes", label: "Quizzes", phase: "Phase 5" },
  { id: "adaptive", label: "Mastery & Gaps", phase: "Phase 6" },
  { id: "planner", label: "Study Planner", phase: "Phase 7" },
  { id: "analytics", label: "Analytics", phase: "Phase 7" },
];
