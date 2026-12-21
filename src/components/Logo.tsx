import { cn } from '../lib/cn';

/*
 * Marca do Fairuno: F com check dentro do quadro de foco da câmera, anel de moeda e selo de conferido.
 * Arquivos-mestre em Logos/Novas (SVG); ícones do app e favicon em public/.
 */
const RING = 'M644 366.5A140.5 140.5 0 1 1 567 285.5';
const FRAME =
  'M429 372V347.5A15 15 0 0 1 444 332.5H469M429 457.5V482A15 15 0 0 0 444 497H469M594 457.5V482A15 15 0 0 1 579 497H554.5';
const LETTER_F =
  'M469.5 412.5V377A22 22 0 0 1 491.5 355H560.5C559 371 550 380.5 540 380.5H495.5V405H530.5C520 413 511 421 504 430.5C493 423 481 417 469.5 412.5ZM469.5 452L487.5 474.5H469.5ZM462 429.5L467.5 423.5Q469 422.3 471 423.2C483 428 494 436 505.5 443.5C525 421 553 395 587 380.3Q588.5 379.8 589.5 381.3L591.8 385Q592.5 386.3 591 387.3C562 405 537 434 515.5 470Q513 474.3 507 474.3H504Q499 474.3 497 470.5C486 455 475 441 462 429.5Z';
const BADGE_CHECK = 'M598.5 313L612 327L641.5 297.5';
const WORD =
  'M265 609H326.3V627H285.5V649.5H321V667H285.5V704.5H265ZM331 668.2A35 38.3 0 0 1 401 668.2A35 38.3 0 0 1 331 668.2ZM350.9 668.2A19.3 20.8 0 0 0 389.5 668.2A19.3 20.8 0 0 0 350.9 668.2ZM389 632H408.5V704.5H389ZM425.5 658.5L445 643V704.5H425.5ZM461.7 632H480.5V642C485 634 493 630 505.3 630.6V650.5C490 649 481.3 656 481.3 671V704.5H461.7ZM515 632H534.8V672C534.8 683 540 688.5 549 688.5C558 688.5 563.5 682 563.5 672V632H583.5V704.5H565V696C560 703 553 706.5 543 706.5C526 706.5 515 696 515 677ZM600 704.5V632H619.3V640.5C624 633.5 632 630 641 630C658 630 669 641 669 659V704.5H649.3V663C649.3 653 644 647.5 635 647.5C626 647.5 619.7 654 619.7 664V704.5ZM680.3 668.2A39.1 38.3 0 0 1 758.5 668.2A39.1 38.3 0 0 1 680.3 668.2ZM700 668.2A19.4 20.8 0 0 0 738.8 668.2A19.4 20.8 0 0 0 700 668.2Z';
const WORD_CUT = 'M425.5 632H445L425.5 647Z';

/** Dourado some no branco: em fundo claro o F, o quadro e o nome ficam em petróleo */
const TONES = {
  light: { ink: 'text-petrol', letter: 'text-petrol' },
  dark: { ink: 'text-white', letter: 'text-gold' },
};
type Tone = keyof typeof TONES;

/** Só o símbolo, sem fundo. `compact`: tira o quadro da câmera e aumenta o F, para tamanhos até uns 40px. */
export function LogoSymbol({ className, tone, compact }: { className?: string; tone: Tone; compact?: boolean }) {
  const { ink, letter } = TONES[tone];
  return (
    <svg viewBox="358 261 313 308" aria-hidden className={cn('shrink-0', className)}>
      <path d={RING} fill="none" className="stroke-gold" strokeWidth={compact ? 22 : 18} />
      {!compact && <path d={FRAME} fill="none" stroke="currentColor" className={ink} strokeWidth="10" />}
      <path
        d={LETTER_F}
        fill="currentColor"
        className={letter}
        transform={compact ? 'translate(508 424) scale(1.36) translate(-527 -414.7)' : undefined}
      />
      <circle cx="620" cy="312" r="46.5" className="fill-mint" />
      <path d={BADGE_CHECK} fill="none" className="stroke-petrol" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Ícone de app: quadrado petróleo com o símbolo (tela de carregamento). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span className={cn('grid h-9 w-9 shrink-0 select-none place-items-center rounded-[22%] bg-petrol', className)}>
      <LogoSymbol tone="dark" compact className="h-[78%] w-[78%]" />
    </span>
  );
}

/** Logo horizontal; `inverted` para fundo petróleo ou foto escura. */
export function Logo({ inverted, tagline, className }: { inverted?: boolean; tagline?: string; className?: string }) {
  const tone: Tone = inverted ? 'dark' : 'light';
  return (
    // dir=ltr: a marca fica igual em todos os idiomas (símbolo antes do nome, também em árabe)
    <span dir="ltr" className={cn('flex items-center gap-2', className)}>
      <LogoSymbol tone={tone} compact className="h-9 w-9" />
      <span>
        <svg viewBox="265 600 494 107" role="img" aria-label="Fairuno" className={cn('block h-[21px] w-auto', TONES[tone].ink)}>
          <path d={WORD} fill="currentColor" />
          <path d={WORD_CUT} className="fill-gold" />
          <circle cx="435.3" cy="612" r="11.8" className="fill-mint" />
        </svg>
        {tagline && <span className={cn('mt-0.5 block text-[11px]', inverted ? 'text-white/60' : 'text-ink-2')}>{tagline}</span>}
      </span>
    </span>
  );
}
