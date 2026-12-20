import { useI18n } from '../../i18n';
import { cn } from '../../lib/cn';
import type { VerdictLevel } from '../../types';
import { AlertTriangle, CheckCircle2, ShieldAlert, type IconType } from '../icons';

export const VERDICT_TONE: Record<VerdictLevel, string> = {
  fair: 'border-fair-line bg-fair-soft text-fair',
  tourist: 'border-tourist-line bg-tourist-soft text-tourist',
  abusive: 'border-abusive-line bg-abusive-soft text-abusive',
};

export const VERDICT_ICONS: Record<VerdictLevel, IconType> = {
  fair: CheckCircle2,
  tourist: AlertTriangle,
  abusive: ShieldAlert,
};

/** Selo reto do veredito. A cor nunca vem sozinha: tem sempre o texto junto. */
export function Stamp({ verdict, size = 'md', className }: { verdict: VerdictLevel; size?: 'sm' | 'md'; className?: string }) {
  const { t } = useI18n();
  const Icon = VERDICT_ICONS[verdict];
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center whitespace-nowrap rounded-md border font-bold uppercase',
        size === 'sm' ? 'gap-1 px-1.5 py-0.5 text-[11px]' : 'gap-1.5 px-2.5 py-1.5 text-sm ltr:tracking-wide',
        VERDICT_TONE[verdict],
        className,
      )}
    >
      {size === 'md' && <Icon className="h-4 w-4 stroke-[2.25]" />}
      {t(`verdict.${verdict}.short`)}
    </span>
  );
}
