export interface NavItem {
  id: string;
  label: string;
  href?: string;
  phase?: string;
  enabled: boolean;
}

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard", href: "/", enabled: true },
  { id: "workspaces", label: "Workspaces", href: "/workspaces", enabled: true },
  { id: "documents", label: "Documents", href: "/documents", enabled: true },
  { id: "knowledge", label: "Knowledge Map", href: "/knowledge", enabled: true },
  { id: "tutor", label: "AI Tutor", href: "/tutor", enabled: true },
  { id: "materials", label: "Learning Materials", href: "/materials", enabled: true },
  { id: "flashcards", label: "Flashcards", href: "/flashcards", enabled: true },
  { id: "quizzes", label: "Quizzes", href: "/quizzes", enabled: true },
  { id: "adaptive", label: "Mastery & Gaps", phase: "Phase 6", enabled: false },
  { id: "planner", label: "Study Planner", phase: "Phase 7", enabled: false },
  { id: "analytics", label: "Analytics", phase: "Phase 7", enabled: false },
  { id: "settings", label: "Settings", href: "/settings", enabled: true },
];
