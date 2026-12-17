import type { ReactNode } from 'react';

import { cn } from '../../utils/cn';

export interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className }: CardProps) {
  return (
    <div className={cn('rounded-lg border border-slate-200 bg-surface p-6 shadow-card', className)}>
      {children}
    </div>
  );
}
