import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { useI18n } from '../i18n';
import { cn } from '../lib/cn';
import { ChevronLeft, ChevronRight, X } from './icons';

const CONTROL = 'grid h-11 w-11 shrink-0 place-items-center rounded-lg transition-colors hover:bg-petrol-2';

interface PhotoViewerProps {
  src: string;
  alt: string;
  /** Nome do lugar e crédito */
  caption: ReactNode;
  counter: string;
  /** Botão extra na barra, antes das setas (ex.: planejar viagem para o lugar) */
  action?: ReactNode;
  onMove: (step: 1 | -1) => void;
  onClose: () => void;
}

/** Foto em tela cheia. Um toque aproxima no ponto tocado (arraste para andar por ela); outro volta. Esc fecha. */
export function PhotoViewer({ src, alt, caption, counter, action, onMove, onClose }: PhotoViewerProps) {
  const { t, info } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const [zoomed, setZoomed] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const el = dialog.current;
    const { overflow } = document.documentElement.style;
    // <dialog> nativo: prende o foco, fecha no Esc e devolve o foco ao sair
    if (!el?.open) el?.showModal();
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = overflow;
      el?.close();
    };
  }, []);

  const move = (step: 1 | -1) => {
    setZoomed(false);
    onMove(step);
  };

  const toggleZoom = (e: MouseEvent<HTMLButtonElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    // Pelo teclado não há ponto clicado: aproxima no centro
    const x = e.detail === 0 ? 0.5 : (e.clientX - box.left) / box.width;
    const y = e.detail === 0 ? 0.5 : (e.clientY - box.top) / box.height;
    setZoomed(!zoomed);
    if (zoomed) return;
    requestAnimationFrame(() => {
      const el = area.current;
      el?.scrollTo(x * el.scrollWidth - el.clientWidth / 2, y * el.scrollHeight - el.clientHeight / 2);
    });
  };

  return (
    <dialog
      ref={dialog}
      aria-label={alt}
      // O aviso de fechamento chega atrasado: se já reabriu (React em desenvolvimento monta duas vezes), ignora
      onClose={() => !dialog.current?.open && onClose()}
      onKeyDown={(e) => {
        if (zoomed || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
        move((e.key === 'ArrowRight') === (info.dir === 'ltr') ? 1 : -1);
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-petrol p-0 text-white motion-safe:animate-overlay-in"
    >
      <div className="flex h-full flex-col">
        <div
          ref={area}
          dir="ltr"
          className={cn('flex min-h-0 flex-1 overscroll-contain', zoomed ? 'overflow-auto' : 'items-center justify-center overflow-hidden')}
          onTouchStart={(e) => (touch.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null)}
          onTouchEnd={(e) => {
            if (!touch.current || zoomed) return;
            const dx = e.changedTouches[0].clientX - touch.current.x;
            const dy = e.changedTouches[0].clientY - touch.current.y;
            touch.current = null;
            if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
            move(dx < 0 === (info.dir === 'ltr') ? 1 : -1);
          }}
        >
          <button
            type="button"
            aria-label={t('home.zoom')}
            aria-pressed={zoomed}
            onClick={toggleZoom}
            className={cn('m-auto block shrink-0', zoomed ? 'cursor-zoom-out' : 'max-h-full max-w-full cursor-zoom-in')}
          >
            <img
              key={src}
              src={src}
              alt={alt}
              draggable={false}
              className={cn(
                'block motion-safe:animate-overlay-in',
                // Aproximada: o dobro da tela no computador; no celular, pela altura, para ver de perto
                zoomed ? 'h-[100dvh] w-auto max-w-none lg:h-auto lg:w-[200vw]' : 'max-h-[calc(100dvh-4.5rem)] max-w-full object-contain',
              )}
            />
          </button>
        </div>

        <div className="flex h-[4.5rem] shrink-0 items-center gap-1 border-t border-white/15 px-4 sm:px-6">
          <div className="me-auto min-w-0">{caption}</div>
          {action}
          <button type="button" aria-label={t('common.previous')} onClick={() => move(-1)} className={CONTROL}>
            <ChevronLeft className="h-5 w-5 rtl:-scale-x-100" />
          </button>
          <bdi dir="ltr" className="hidden shrink-0 font-mono text-sm tabular-nums sm:block">
            {counter}
          </bdi>
          <button type="button" aria-label={t('common.next')} onClick={() => move(1)} className={CONTROL}>
            <ChevronRight className="h-5 w-5 rtl:-scale-x-100" />
          </button>
          <button type="button" autoFocus aria-label={t('common.close')} onClick={() => dialog.current?.close()} className={CONTROL}>
            <X className="h-6 w-6" />
          </button>
        </div>
      </div>
    </dialog>
  );
}
