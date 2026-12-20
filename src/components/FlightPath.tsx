import { prefersReducedMotion } from './Reveal';

/** Avião visto de cima, voltado para a direita (24 × 24) */
export const PLANE_PATH = 'M16 10h4a2 2 0 0 1 0 4h-4l-4 7h-3l2 -7h-4l-2 2h-3l2 -4l-2 -4h3l2 2h4l-2 -7h3z';

const ROUTE = 'M-60 86 C 260 86 340 22 600 22 S 940 86 1260 86';

/** Avião cruzando uma rota pontilhada. Só enfeite: some para leitores de tela. */
export function FlightPath({ className }: { className?: string }) {
  return (
    <div aria-hidden className={className}>
      <svg viewBox="0 0 1200 100" preserveAspectRatio="xMidYMid slice" className="h-full w-full overflow-visible rtl:-scale-x-100">
        <path d={ROUTE} fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="2 8" strokeLinecap="round" />
        {/* Quem pediu menos movimento vê o avião parado no alto da rota */}
        {prefersReducedMotion() ? (
          <Plane transform="translate(600 22)" />
        ) : (
          <g>
            <Plane />
            <animateMotion dur="14s" repeatCount="indefinite" rotate="auto" path={ROUTE} />
          </g>
        )}
      </svg>
    </div>
  );
}

function Plane({ transform }: { transform?: string }) {
  return (
    <g transform={transform}>
      <path
        transform="scale(1.5) translate(-12 -12)"
        fill="currentColor"
        d={PLANE_PATH}
      />
    </g>
  );
}
