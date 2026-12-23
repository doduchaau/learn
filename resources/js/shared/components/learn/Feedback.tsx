import type { ReactNode } from 'react';
import { vi } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import { IconAlert, IconCheck } from '@/components/ui/Icons';

export function Feedback({ correct, children }: { correct: boolean; children?: ReactNode }) {
  return (
    <div
      role="status"
      className={cn(
        'flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm',
        correct ? 'tone-good' : 'tone-bad',
      )}
    >
      <span className="mt-0.5 shrink-0">
        {correct ? <IconCheck className="h-4 w-4" /> : <IconAlert className="h-4 w-4" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{correct ? vi.common.correct : vi.common.wrong}</p>
        {children && <div className="mt-1 leading-relaxed opacity-95">{children}</div>}
      </div>
    </div>
  );
}
