import { useEffect, type RefObject } from 'react';

export const scrollRange = () => document.documentElement.scrollHeight - window.innerHeight;

/**
 * Passa a rolagem da página para o elemento em variáveis de CSS, sem renderizar o React a cada pixel:
 * --flown (0 no topo, 1 no fim), --facing (1 descendo, -1 subindo) e data-top (no topo da página).
 */
export function useScrollFlight(ref: RefObject<HTMLElement>) {
  useEffect(() => {
    let frame = 0;
    let last = window.scrollY;
    const update = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const range = scrollRange();
      const y = Math.max(0, window.scrollY);
      el.style.setProperty('--flown', String(range > 0 ? Math.min(1, y / range) : 0));
      el.toggleAttribute('data-top', y <= 8);
      if (Math.abs(y - last) > 2) {
        el.style.setProperty('--facing', y < last ? '-1' : '1');
        last = y;
      }
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    // A página muda de altura sem rolar (ex.: abrir uma pergunta)
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      observer.disconnect();
    };
  }, [ref]);
}
