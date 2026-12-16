import { Providers } from './providers';
import { RoleGuard } from '@/components/auth/RoleGuard';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Providers>
      <RoleGuard allowedRole="admin">{children}</RoleGuard>
    </Providers>
  );
}
