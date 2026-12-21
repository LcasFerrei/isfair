import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div>
      <h2 className="text-2xl font-bold leading-tight tracking-tight lg:text-[32px]">{title}</h2>
      {subtitle && <p className="mt-1 text-ink-2 lg:text-lg">{subtitle}</p>}
    </div>
  );
}

interface SectionHeadingProps {
  title: string;
  eyebrow?: string;
  subtitle?: ReactNode;
  action?: ReactNode;
}

export function SectionHeading({ title, eyebrow, subtitle, action }: SectionHeadingProps) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div>
        {eyebrow && <p className="label">{eyebrow}</p>}
        <h3 className="text-lg font-bold tracking-tight">{title}</h3>
        {subtitle && <p className="mt-0.5 text-sm text-ink-2">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Divider({ className }: { className?: string }) {
  return <hr className={cn('my-6 border-line', className)} />;
}

/** Dado com rótulo curto em cima, como nos campos de um cartão de embarque */
export function Datum({ label, children, className, mono = true }: { label: ReactNode; children: ReactNode; className?: string; mono?: boolean }) {
  return (
    <div className={cn('min-w-0', className)}>
      <p className="label">{label}</p>
      <div className={cn('mt-0.5 font-semibold', mono && 'font-mono tabular-nums')}>{children}</div>
    </div>
  );
}

/** Ícone de linha de lista: solto, sem fundo, numa coluna de largura fixa para os textos alinharem */
export function IconCircle({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('grid h-6 w-6 shrink-0 place-items-center text-petrol', className)}>{children}</span>;
}

interface ListRowProps {
  icon: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  onClick?: () => void;
}

export function ListRow({ icon, title, subtitle, trailing, onClick }: ListRowProps) {
  const content = (
    <>
      {icon}
      <span className="min-w-0 flex-1 self-center">
        <span className="block font-semibold">{title}</span>
        {subtitle && <span className="mt-0.5 block text-sm text-ink-2">{subtitle}</span>}
      </span>
      {trailing}
    </>
  );
  const className = 'flex w-full items-start gap-3 py-3.5 text-start';
  return onClick ? (
    <button type="button" onClick={onClick} className={cn(className, '-mx-4 w-[calc(100%+2rem)] px-4 text-start transition-colors hover:bg-ground active:bg-muted')}>
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  );
}
