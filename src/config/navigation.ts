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
  { id: "exams", label: "Exam Simulator", href: "/exams", enabled: true },
  { id: "adaptive", label: "Mastery & Gaps", href: "/adaptive", enabled: true },
  { id: "planner", label: "Study Planner", href: "/planner", enabled: true },
  { id: "notes", label: "Notes", href: "/notes", enabled: true },
  { id: "studio", label: "Interactive Lab", href: "/studio", enabled: true },
  { id: "analytics", label: "Analytics", href: "/analytics", enabled: true },
  { id: "admin", label: "AI Ops & Audit", href: "/admin", enabled: true },
  { id: "settings", label: "Settings", href: "/settings", enabled: true },
];
