import type { ReactNode } from 'react';
import { WorkspaceShell } from '@/components/WorkspaceShell';

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <WorkspaceShell kind="admin">{children}</WorkspaceShell>;
}
