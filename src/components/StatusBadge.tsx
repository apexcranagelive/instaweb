import { CheckCircle2, Clock, Search, XCircle } from 'lucide-react';
import type { RequestStatus } from '../types/unban.ts';

interface StatusBadgeProps {
  status: RequestStatus;
  size?: 'sm' | 'md';
}

const STATUS_STYLES: Record<
  RequestStatus,
  { text: string; border: string; bg: string; icon: typeof Clock }
> = {
  Pending: {
    text: 'text-amber-300',
    border: 'border-amber-500/35',
    bg: 'bg-amber-500/10',
    icon: Clock,
  },
  'Under Review': {
    text: 'text-sky-300',
    border: 'border-sky-500/35',
    bg: 'bg-sky-500/10',
    icon: Search,
  },
  Approved: {
    text: 'text-emerald-300',
    border: 'border-emerald-500/35',
    bg: 'bg-emerald-500/10',
    icon: CheckCircle2,
  },
  Rejected: {
    text: 'text-red-300',
    border: 'border-red-500/35',
    bg: 'bg-red-500/10',
    icon: XCircle,
  },
};

export function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.Pending;
  const Icon = style.icon;
  const sizing = size === 'md' ? 'px-3 py-1.5 text-sm gap-2' : 'px-2.5 py-1 text-xs gap-1.5';

  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded border font-semibold tracking-wide ${sizing} ${style.bg} ${style.border} ${style.text}`}
    >
      <Icon className={size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5'} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
