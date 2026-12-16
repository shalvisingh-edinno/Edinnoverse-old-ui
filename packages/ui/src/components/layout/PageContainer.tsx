/**
 * PageContainer — max-width content wrapper with standard padding
 * Source: specs/uiux.md §5 Responsive & Platform Matrix
 * Min widths: student 768px, teacher 1024px, admin 1280px
 */
import * as React from 'react';
import { cn } from '../../lib/utils';

type MaxWidth = 'student' | 'teacher' | 'admin' | 'full';

const maxWidthClasses: Record<MaxWidth, string> = {
  student: 'max-w-5xl',
  teacher: 'max-w-6xl',
  admin:   'max-w-7xl',
  full:    'max-w-full',
};

interface PageContainerProps {
  children: React.ReactNode;
  maxWidth?: MaxWidth;
  className?: string;
}

export function PageContainer({ children, maxWidth = 'student', className }: PageContainerProps) {
  return (
    <main
      className={cn(
        'flex-1 w-full mx-auto',
        'px-[var(--spacing-lg)] py-[var(--spacing-lg)]',
        maxWidthClasses[maxWidth],
        className
      )}
    >
      {children}
    </main>
  );
}
