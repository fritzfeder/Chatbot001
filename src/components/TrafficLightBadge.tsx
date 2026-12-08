import {AlertTriangle, CheckCircle2, XCircle} from 'lucide-react';
import {TrafficLightColor} from '../types';

interface TrafficLightBadgeProps {
  color: TrafficLightColor;
  label: string;
  compact?: boolean;
}

export function TrafficLightBadge({color, label, compact = false}: TrafficLightBadgeProps) {
  const styles: Record<TrafficLightColor, string> = {
    green:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800',
    yellow:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800',
    red: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800',
  };

  const Icon = color === 'green' ? CheckCircle2 : color === 'yellow' ? AlertTriangle : XCircle;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border font-medium whitespace-nowrap shrink-0 ${
        compact ? 'px-2 py-1 text-xs' : 'px-2.5 py-1 text-xs'
      } ${styles[color]}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
