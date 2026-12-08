import type { ReactNode } from 'react';
import { WorkspaceShell } from '@/components/WorkspaceShell';

export default function DonorLayout({ children }: { children: ReactNode }) {
  return <WorkspaceShell kind="donor">{children}</WorkspaceShell>;
}
