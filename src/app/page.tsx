import { AppShell } from "@/components/layout/app-shell";
import { SystemStatusPanel } from "@/features/system/components/system-status-panel";

export default function HomePage() {
  return (
    <AppShell>
      <SystemStatusPanel />
    </AppShell>
  );
}
