'use client';

import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';

type Section = { label: string; el: HTMLElement | null };

/**
 * Pagina con menu laterale delle sezioni. Le voci sono i titoli h2 del contenuto
 * (esclusi quelli scritti dagli autori nei testi), quindi non c'è un elenco da tenere aggiornato.
 * Su schermi stretti il menu si apre con un pulsante in basso a destra.
 */
export default function SectionNav({ children }: { children: React.ReactNode }) {
  const content = useRef<HTMLDivElement>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);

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
      setActive(atBottom ? sections.length - 1 : current);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [sections]);

  function go({ el }: Section) {
    setOpen(false);
    if (!el) return window.scrollTo({ top: 0, behavior: 'smooth' });
    el.style.scrollMarginTop = '1rem';
    el.scrollIntoView({ behavior: 'smooth' });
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
          <div className="lg:hidden fixed right-4 bottom-20 md:bottom-4 z-30 flex flex-col items-end gap-2">
            {open && (
              <nav aria-label="Sezioni" className="card p-2 w-56 max-h-[60vh] overflow-y-auto shadow-xl">
                {list}
              </nav>
            )}
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              className="btn-secondary border border-base-600 shadow-xl text-sm"
            >
              ☰ Sezioni
            </button>
          </div>
        </>
      )}
    </div>
  );
}
