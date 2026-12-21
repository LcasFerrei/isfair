import { useEffect, useRef, type PointerEvent } from 'react';
import { scrollRange, useScrollFlight } from '../hooks/useScrollFlight';
import { PLANE_PATH } from './FlightPath';

/** Distância do centro do avião até as pontas da faixa, em px (igual ao inset-y-4 da rota) */
const EDGE = 16;

/**
 * Barra de rolagem em forma de avião, só no computador com mouse: substitui a do navegador (index.css, .plane-scroll).
 * Arrastar o avião ou clicar na rota rola a página; roda do mouse e teclado seguem os do navegador.
 */
export function PlaneScrollbar() {
  const root = useRef<HTMLDivElement>(null);
  /** Onde o avião foi agarrado, para ele não pular para o centro do mouse */
  const grab = useRef<number | null>(null);
  useScrollFlight(root);

  useEffect(() => {
    const { classList } = document.documentElement;
    classList.add('plane-scroll');
    return () => classList.remove('plane-scroll');
  }, []);

  const scrollToPointer = (clientY: number) => {
    const route = window.innerHeight - EDGE * 2;
    const flown = Math.min(1, Math.max(0, (clientY - (grab.current ?? 0) - EDGE) / route));
    window.scrollTo({ top: flown * scrollRange(), behavior: 'instant' });
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const range = scrollRange();
    const plane = EDGE + (range > 0 ? window.scrollY / range : 0) * (window.innerHeight - EDGE * 2);
    const offset = e.clientY - plane;
    grab.current = Math.abs(offset) <= EDGE ? offset : 0;
    scrollToPointer(e.clientY);
  };
  const release = () => (grab.current = null);

  return (
    // Escondida dos leitores de tela: eles já rolam a página por conta própria
    <div
      ref={root}
      aria-hidden
      onPointerDown={onPointerDown}
      onPointerMove={(e) => grab.current !== null && scrollToPointer(e.clientY)}
      onPointerUp={release}
      onPointerCancel={release}
      className="group fixed inset-y-0 right-0 z-30 hidden w-5 cursor-grab touch-none select-none border-l border-white/15 bg-petrol active:cursor-grabbing desk:block print:!hidden"
    >
      <div className="pointer-events-none absolute inset-x-0 inset-y-4">
        <span className="absolute inset-y-0 left-1/2 -ml-px border-l-2 border-dotted border-white/25" />
        <span
          className="absolute inset-y-0 left-1/2 -ml-px border-l-2 border-dotted border-white"
          style={{ clipPath: 'inset(0 0 calc(100% - var(--flown, 0) * 100%) 0)' }}
        />
        <div className="h-full" style={{ transform: 'translateY(calc(var(--flown, 0) * 100%))' }}>
          {/* Bico para baixo ao descer, para cima ao subir */}
          <svg
            viewBox="-2 -2 28 28"
            className="absolute -top-3.5 left-1/2 -ml-3.5 h-7 w-7 fill-gold stroke-petrol stroke-[3] transition-transform duration-300 [paint-order:stroke] motion-reduce:transition-none"
            style={{ transform: 'rotate(calc(var(--facing, 1) * 90deg))' }}
          >
            <path d={PLANE_PATH} strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
