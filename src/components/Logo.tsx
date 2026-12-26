import { cn } from '../lib/cn';

/*
 * Marca do Fairuno: etiqueta de preço com check dentro do quadro de foco da câmera, e o brilho do achado.
 * Arquivos-mestre em Logos/Novas (SVG); ícones do app e favicon em public/.
 */
const FRAME = 'M180 438V280A88 88 0 0 1 268 192H422M1088 853V1015A83 83 0 0 1 1005 1098H848';
const TAG =
  'M1011 433L993 283C988 243 958 218 918 218H672C646 218 626 231 608 249L88 765C49 804 49 861 88 900L385 1190C418 1222 471 1222 505 1189L635 1058C585 1056 550 1030 525 995C450 895 390 800 285 738C270 728 269 717 280 702C350 605 490 585 633 735C740 612 860 520 1000 448C1009 443 1012 441 1011 433ZM912 364A55 55 0 1 0 802 364A55 55 0 1 0 912 364Z';
const CHECK =
  'M334 714C400 655 510 660 622 795Q633 807 645 795C780 640 980 470 1215 410C1250 402 1268 440 1235 458C1020 580 860 750 712 970C680 1018 610 1022 570 975C500 890 430 785 334 714Z';
const STAR =
  'M1127 54A12 12 0 0 1 1151 54C1157 110 1195 150 1251 159A12 12 0 0 1 1251 183C1190 190 1158 228 1151 288A12 12 0 0 1 1127 288C1120 228 1088 190 1026 183A12 12 0 0 1 1026 159C1082 150 1121 110 1127 54Z';

/** Cores só da marca; botões e textos do app seguem a paleta do tailwind.config */
const TONES = {
  light: { frame: '#0B2545', tag: '#0284C7', check: '#10B981', star: '#F59E0B' },
  dark: { frame: '#FFFFFF', tag: '#0284C7', check: '#10B981', star: '#F59E0B' },
  icon: { frame: '#FFFFFF', tag: '#FFFFFF', check: '#F59E0B', star: '#F59E0B' },
};

/** Só o símbolo, sem fundo. `tone`: fundo claro, fundo azul-marinho ou ícone do app. `starClassName` anima o brilho. */
export function LogoSymbol({ className, tone, starClassName }: { className?: string; tone: keyof typeof TONES; starClassName?: string }) {
  const color = TONES[tone];
  return (
    <svg viewBox="45 30 1230 1200" aria-hidden className={cn('shrink-0', className)}>
      <path d={FRAME} fill="none" stroke={color.frame} strokeWidth="58" strokeLinecap="round" />
      <path d={TAG} fill={color.tag} fillRule="evenodd" />
      <path d={CHECK} fill={color.check} />
      <path d={STAR} fill={color.star} className={starClassName} />
    </svg>
  );
}

/** Ícone de app: quadrado azul-marinho com a etiqueta branca (tela de carregamento). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span className={cn('grid h-9 w-9 shrink-0 select-none place-items-center rounded-[22%] bg-navy', className)}>
      <LogoSymbol tone="icon" className="h-[70%] w-[70%]" />
    </span>
  );
}

interface LogoProps {
  /** Fundo azul-marinho */
  inverted?: boolean;
  /** Sobre foto: nome todo branco, porque o azul some */
  onPhoto?: boolean;
  tagline?: string;
  className?: string;
}

/** Logo horizontal */
export function Logo({ inverted, onPhoto, tagline, className }: LogoProps) {
  const light = inverted || onPhoto;
  return (
    // dir=ltr: a marca fica igual em todos os idiomas (símbolo antes do nome, também em árabe)
    <span dir="ltr" className={cn('flex items-center gap-2', className)}>
      <LogoSymbol tone={onPhoto ? 'icon' : inverted ? 'dark' : 'light'} className="h-9 w-9" />
      <span>
        <span className="block text-xl font-bold leading-none tracking-tight">
          <span className={light ? 'text-white' : 'text-navy'}>Fair</span>
          <span className={onPhoto ? 'text-white' : 'text-[#0284C7]'}>uno</span>
        </span>
        {tagline && <span className={cn('mt-0.5 block text-[11px]', light ? 'text-white/60' : 'text-ink-2')}>{tagline}</span>}
      </span>
    </span>
  );
}
