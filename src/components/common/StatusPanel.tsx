import type { ReactNode } from 'react';

type StatusPanelProps = {
  children: ReactNode;
  role?: 'status' | 'alert';
  variant?: 'page' | 'pane';
};

export function StatusPanel({
  children,
  role = 'status',
  variant = 'pane',
}: StatusPanelProps) {
  const className =
    variant === 'page'
      ? 'flex min-h-dvh items-center justify-center bg-white p-8'
      : 'flex min-h-0 flex-1 items-center justify-center bg-white p-8';

  return (
    <div className={className}>
      <div role={role} className="text-center text-sm text-content-muted">
        {children}
      </div>
    </div>
  );
}
