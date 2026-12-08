import type { ReactNode } from 'react';
import { WorkspaceShell } from '@/components/WorkspaceShell';

export default function NgoLayout({ children }: { children: ReactNode }) {
  return <WorkspaceShell kind="ngo">{children}</WorkspaceShell>;
}
