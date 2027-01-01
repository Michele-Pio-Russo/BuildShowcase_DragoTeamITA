'use client';

import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';

type Section = { label: string; el: HTMLElement | null };

// altezza di una voce nell'elenco su telefono
const STEP = 44;
// corsa della maniglia: distanza dal bordo alto e da quello basso (sotto c'è la barra di navigazione)
const TRACK_TOP = 72;
const TRACK_BOTTOM = 120;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Pagina con menu laterale delle sezioni. Le voci sono i titoli h2 del contenuto
 * (esclusi quelli scritti dagli autori nei testi), quindi non c'è un elenco da tenere aggiornato.
 * Su schermi stretti c'è una maniglia sul bordo destro che segue la posizione nella pagina:
 * toccata apre l'elenco in sovrimpressione, trascinata fa scorrere il testo, con le voci
 * che scivolano insieme a lei.
 */
export default function SectionNav({ children }: { children: React.ReactNode }) {
  const content = useRef<HTMLDivElement>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const [scrolling, setScrolling] = useState(false);
  const [dragging, setDragging] = useState(false);
  // a che punto della pagina siamo (da 0 a 1) e quanto è alta la finestra
  const [view, setView] = useState({ progress: 0, height: 0 });
  const drag = useRef<{ y: number; progress: number; moved: boolean } | null>(null);

  useEffect(() => {
    const headings = Array.from(content.current?.querySelectorAll('h2') ?? []).filter(
      (h) => !h.closest('.prose')
    );
    setSections([
      { label: 'Inizio', el: null },
      // il numero tra parentesi (i commenti) arriva dopo: nel menu non serve
      ...headings.map((el) => ({ label: (el.textContent ?? '').replace(/\s*\(\d+\)\s*$/, ''), el })),
    ]);
  }, [children]);

  useEffect(() => {
    function onScroll() {
      let current = 0;
      sections.forEach((s, i) => {
        if (s.el && s.el.getBoundingClientRect().top <= 120) current = i;
      });
      const atBottom =
        window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      setActive(atBottom ? sections.length - 1 : window.scrollY === 0 ? 0 : current);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setView({ progress: max > 0 ? clamp(window.scrollY / max, 0, 1) : 0, height: window.innerHeight });
    }
    onScroll();
    // la maniglia si fa notare mentre si scorre, poi torna discreta
    let idle: ReturnType<typeof setTimeout>;
    function moved() {
      onScroll();
      setScrolling(true);
      clearTimeout(idle);
      idle = setTimeout(() => setScrolling(false), 1200);
    }
    window.addEventListener('scroll', moved, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      clearTimeout(idle);
      window.removeEventListener('scroll', moved);
      window.removeEventListener('resize', onScroll);
    };
  }, [sections]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // un colpetto di vibrazione (dove c'è) a ogni sezione attraversata col dito
  useEffect(() => {
    if (drag.current?.moved) navigator.vibrate?.(8);
  }, [active]);

  function go({ el }: Section) {
    if (!el) return window.scrollTo({ top: 0, behavior: 'smooth' });
    el.style.scrollMarginTop = '1rem';
    el.scrollIntoView({ behavior: 'smooth' });
  }

  const track = Math.max(1, view.height - TRACK_TOP - TRACK_BOTTOM);
  const handleY = TRACK_TOP + view.progress * track;
  // la voce attuale sta accanto alla maniglia, senza far uscire l'elenco dallo schermo quando ci sta
  const listHeight = sections.length * STEP;
  const aligned = handleY - active * STEP - STEP / 2;
  const listTop = listHeight + 16 <= view.height ? clamp(aligned, 8, view.height - listHeight - 8) : aligned;

  function dragTo(y: number) {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.abs(y - d.y) < 6) return;
    d.moved = true;
    setOpen(true);
    setDragging(true);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: clamp(d.progress + (y - d.y) / track, 0, 1) * max, behavior: 'instant' });
  }

  function release() {
    const d = drag.current;
    drag.current = null;
    setDragging(false);
    if (!d) return;
    // un tocco apre o chiude l'elenco; dopo un trascinamento si chiude da solo
    setOpen((o) => (d.moved ? false : !o));
  }

  const list = (
    <ul className="space-y-0.5">
      {sections.map((s, i) => (
        <li key={i}>
          <button
            type="button"
            onClick={() => go(s)}
            aria-current={i === active ? 'true' : undefined}
            className={clsx(
              'w-full text-left text-sm px-3 py-1.5 border-l-2 transition-colors',
              i === active
                ? 'border-accent-400 text-accent-300'
                : 'border-base-700 text-slate-400 hover:text-slate-200'
            )}
          >
            {s.label}
          </button>
        </li>
      ))}
    </ul>
  );

  // con la sola voce "Inizio" il menu non serve
  const show = sections.length > 1;

  return (
    <div className="lg:flex">
      <div className="flex-1 min-w-0">
        <div ref={content} className="max-w-4xl mx-auto px-4 md:px-8 py-6 md:py-8">
          {children}
        </div>
      </div>
      {show && (
        <>
          <nav aria-label="Sezioni" className="hidden lg:block w-48 shrink-0 pr-4 py-8">
            <div className="sticky top-6 max-h-[calc(100vh-3rem)] overflow-y-auto">{list}</div>
          </nav>
          <div className="lg:hidden">
            {/* resta sempre montato, così entra ed esce con un'animazione */}
            <div
              onClick={() => setOpen(false)}
              className={clsx(
                'fixed inset-0 z-40 touch-none bg-gradient-to-l from-base-950 via-base-950/80 to-transparent',
                'transition-[opacity,visibility] duration-200 motion-reduce:transition-none',
                open ? 'visible opacity-100' : 'invisible opacity-0'
              )}
            >
              <nav
                aria-label="Sezioni"
                style={{ transform: `translateY(${listTop}px)` }}
                className="absolute right-12 top-0 flex flex-col items-end transition-transform duration-300 ease-out motion-reduce:transition-none"
              >
                {sections.map((sec, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-current={i === active ? 'true' : undefined}
                    onClick={() => {
                      setOpen(false);
                      go(sec);
                    }}
                    // le voci arrivano da destra una dopo l'altra
                    style={{ height: STEP, transitionDelay: open ? `${i * 20}ms` : '0ms' }}
                    className={clsx(
                      'shrink-0 flex items-center transition-transform duration-200 ease-out motion-reduce:transition-none',
                      open ? 'translate-x-0' : 'translate-x-8'
                    )}
                  >
                    <span
                      className={clsx(
                        'block max-w-[65vw] truncate rounded-md px-3 text-sm font-medium origin-right',
                        'transition-all duration-200 motion-reduce:transition-none',
                        i === active ? 'py-2 scale-110 bg-slate-100 text-base-950 shadow-lg' : 'py-1 text-slate-200'
                      )}
                    >
                      {sec.label}
                    </span>
                  </button>
                ))}
              </nav>
            </div>
            <button
              type="button"
              aria-label="Sezioni"
              aria-expanded={open}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = { y: e.clientY, progress: view.progress, moved: false };
              }}
              onPointerMove={(e) => dragTo(e.clientY)}
              onPointerUp={release}
              onPointerCancel={() => {
                drag.current = null;
                setDragging(false);
              }}
              // da tastiera non ci sono eventi del puntatore
              onClick={(e) => e.detail === 0 && setOpen((o) => !o)}
              style={{ top: handleY }}
              className={clsx(
                'fixed right-0 -translate-y-1/2 z-40 touch-none select-none w-8 h-11 rounded-l-full origin-right',
                'flex items-center justify-center bg-base-700 border border-r-0 border-base-600 text-slate-200',
                'transition-[opacity,transform] duration-200 motion-reduce:transition-none',
                dragging && 'scale-125',
                open || scrolling ? 'opacity-100' : 'opacity-40'
              )}
            >
              <svg viewBox="0 0 12 20" className="w-2.5 h-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M2 7l4-4 4 4M2 13l4 4 4-4" />
              </svg>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
