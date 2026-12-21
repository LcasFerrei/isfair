import { useRef, useState } from 'react';
import { useScrollFlight } from '../hooks/useScrollFlight';
import { PLANE_PATH } from './FlightPath';
import { prefersReducedMotion } from './Reveal';

/**
 * Aviões do cabeçalho da página inicial (só enfeite). O pai precisa ter posição (sticky/relative).
 * 1. Ao abrir o site, um cruza o cabeçalho uma vez, por trás do logo e dos botões, e some.
 * 2. Ao rolar, outro anda pela linha de baixo e mostra quanto falta da página. Só em telas de toque:
 *    no computador quem faz isso é a barra de rolagem (PlaneScrollbar).
 */
export function HeaderFlight() {
  const [opening, setOpening] = useState(() => !prefersReducedMotion());
  const root = useRef<HTMLDivElement>(null);

  useScrollFlight(root);

  return (
    // Em árabe tudo espelhado: os aviões vão da direita para a esquerda
    <div aria-hidden dir="ltr" className="pointer-events-none absolute inset-0 rtl:-scale-x-100">
      {opening && (
        <div className="absolute inset-0 overflow-hidden">
          <div onAnimationEnd={(e) => e.target === e.currentTarget && setOpening(false)} className="flex h-full animate-fly-across items-center">
            <div className="flex animate-fly-arc items-center">
              <span className="w-40 -translate-x-full border-t-2 border-dotted border-white/40" />
              <svg viewBox="0 0 24 24" className="-ms-40 h-7 w-7 fill-white">
                <path d={PLANE_PATH} />
              </svg>
            </div>
          </div>
        </div>
      )}

      {/* will-change: camada própria. Sem ela o avião estica a camada azul do cabeçalho para baixo, e o Chrome do Android
          às vezes pinta a borda dela como uma linha escura sobre a página */}
      <div ref={root} className="absolute inset-x-0 bottom-0 h-0 overflow-x-clip will-change-transform transition-opacity duration-300 data-[top]:opacity-0 desk:hidden">
        <div className="relative mx-3">
          <span
            className="absolute inset-x-0 -top-0.5 border-t-2 border-dotted border-white/60"
            style={{ clipPath: 'inset(0 calc(100% - var(--flown, 0) * 100%) 0 0)' }}
          />
          <div className="w-full" style={{ transform: 'translateX(calc(var(--flown, 0) * 100%))' }}>
            {/* Contorno azul: o avião fica metade no cabeçalho e metade sobre a página clara */}
            <svg
              viewBox="-2 -2 28 28"
              className="absolute -left-3 -top-3 h-6 w-6 fill-white stroke-navy stroke-[3] transition-transform duration-300 [paint-order:stroke] motion-reduce:transition-none"
              style={{ transform: 'scaleX(var(--facing, 1))' }}
            >
              <path d={PLANE_PATH} strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
