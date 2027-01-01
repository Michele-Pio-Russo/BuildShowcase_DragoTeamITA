'use client';

import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';

type Section = { label: string; el: HTMLElement | null };

// quanto va trascinata la maniglia per passare alla sezione accanto (l'altezza di una voce)
const STEP = 36;

/**
 * Pagina con menu laterale delle sezioni. Le voci sono i titoli h2 del contenuto
 * (esclusi quelli scritti dagli autori nei testi), quindi non c'è un elenco da tenere aggiornato.
 * Su schermi stretti c'è una maniglia sul bordo destro: toccata apre l'elenco in
 * sovrimpressione, trascinata in su o in giù passa da una sezione all'altra.
 */
export default function SectionNav({ children }: { children: React.ReactNode }) {
  const content = useRef<HTMLDivElement>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const [scrolling, setScrolling] = useState(false);
  const drag = useRef<{ y: number; from: number; to: number; moved: boolean } | null>(null);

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
    return () => {
      clearTimeout(idle);
      window.removeEventListener('scroll', moved);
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

  function go({ el }: Section, behavior: ScrollBehavior = 'smooth') {
    if (!el) return window.scrollTo({ top: 0, behavior });
    el.style.scrollMarginTop = '1rem';
    el.scrollIntoView({ behavior });
  }

  function dragTo(y: number) {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.abs(y - d.y) < 8) return;
    d.moved = true;
    setOpen(true);
    const to = Math.min(sections.length - 1, Math.max(0, d.from + Math.round((y - d.y) / STEP)));
    if (to === d.to) return;
    d.to = to;
    go(sections[to], 'instant');
    setActive(to);
  }

  function release() {
    const d = drag.current;
    drag.current = null;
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
            {open && (
              <div
                onClick={() => setOpen(false)}
                className="fixed inset-0 z-40 touch-none bg-gradient-to-l from-base-950 via-base-950/80 to-transparent"
              >
                <nav
                  aria-label="Sezioni"
                  className="absolute right-12 top-1/2 -translate-y-1/2 max-h-[80vh] overflow-y-auto flex flex-col items-end"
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
                      style={{ height: STEP }}
                      className="shrink-0 flex items-center"
                    >
                      <span
                        className={clsx(
                          'block max-w-[60vw] truncate rounded-md px-3 py-1 text-sm font-medium',
                          i === active ? 'bg-slate-100 text-base-950' : 'text-slate-200'
                        )}
                      >
                        {sec.label}
                      </span>
                    </button>
                  ))}
                </nav>
              </div>
            )}
            <button
              type="button"
              aria-label="Sezioni"
              aria-expanded={open}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = { y: e.clientY, from: active, to: active, moved: false };
              }}
              onPointerMove={(e) => dragTo(e.clientY)}
              onPointerUp={release}
              onPointerCancel={() => (drag.current = null)}
              // da tastiera non ci sono eventi del puntatore
              onClick={(e) => e.detail === 0 && setOpen((o) => !o)}
              className={clsx(
                'fixed right-0 top-1/2 -translate-y-1/2 z-40 touch-none select-none w-8 h-11 rounded-l-full',
                'flex items-center justify-center bg-base-700 border border-r-0 border-base-600 text-slate-200 transition-opacity',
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
