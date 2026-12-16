import { AppShell } from '@edinnoverse/ui';

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell role="student">
      {children}
    </AppShell>
  );
}
