import { cn } from '../lib/cn';

/*
 * Marca do IsFair: etiqueta de preço com check dentro do quadro de foco da câmera.
 * Arquivos-mestre em brand/ (SVG); ícones do app e favicon em public/.
 * Grade 24×24, traço 2, como os ícones Tabler do resto do app.
 */
const FRAME = 'M2 6.5V3.5A1.5 1.5 0 0 1 3.5 2h3M22 17.5v3a1.5 1.5 0 0 1-1.5 1.5h-3';
const TAG =
  'M13.2 3.5H19a1.5 1.5 0 0 1 1.5 1.5v5.8L11.3 20a1.4 1.4 0 0 1-2 0l-1.15-1.15a1.25 1.25 0 0 0-1.77-1.77L4 14.7a1.4 1.4 0 0 1 0-2z';
const CHECK = 'M8.6 12.6l2.6 2.6 4.6-4.6';

/** Só o símbolo, sem fundo. `line` e `check` são classes de cor (stroke via currentColor). */
export function LogoSymbol({ className, line, check }: { className?: string; line: string; check: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className={cn('shrink-0', className)}>
      <g className={line} stroke="currentColor">
        <path d={FRAME} strokeWidth="1.8" strokeLinecap="round" />
        <path d={TAG} strokeWidth="2" strokeLinejoin="round" />
        <circle cx="16.6" cy="7.4" r="1.25" strokeWidth="1.8" />
      </g>
      <path d={CHECK} className={check} stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Ícone de app: quadrado azul-marinho com o símbolo branco (tela de carregamento). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span className={cn('grid h-9 w-9 shrink-0 select-none place-items-center rounded-[22%] bg-navy', className)}>
      <LogoSymbol line="text-white" check="text-white" className="h-[72%] w-[72%]" />
    </span>
  );
}

/** Logo horizontal; `inverted` para fundo azul-marinho. */
export function Logo({ inverted, tagline, className }: { inverted?: boolean; tagline?: string; className?: string }) {
  return (
    // dir=ltr: a marca fica igual em todos os idiomas (símbolo antes do nome, também em árabe)
    <span dir="ltr" className={cn('flex items-center gap-2', className)}>
      <LogoSymbol
        className="h-8 w-8"
        line={inverted ? 'text-white' : 'text-navy'}
        // No azul-marinho, o azul de ação fica apagado: usa um tom mais claro dele
        check={inverted ? 'text-[#5AA9E6]' : 'text-action'}
      />
      <span>
        <span className="block text-xl font-bold leading-none tracking-tight">
          <span className={inverted ? 'text-white' : 'text-navy'}>Is</span>
          <span className={inverted ? 'text-white' : 'text-action'}>Fair</span>
        </span>
        {tagline && <span className={cn('mt-0.5 block text-[11px]', inverted ? 'text-white/60' : 'text-ink-2')}>{tagline}</span>}
      </span>
    </span>
  );
}
