'use client';

import { useEffect, type ReactNode } from 'react';

/** Finestra sopra la pagina: si chiude con Esc, toccando fuori o con il suo pulsante. */
export default function ModDialog({
  label,
  onClose,
  className = 'max-w-3xl',
  children,
}: {
  label: string;
  onClose: () => void;
  className?: string;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/80 flex items-start justify-center p-3 sm:p-8"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`card w-full max-h-full flex flex-col overflow-hidden ${className}`}
      >
        {children}
      </div>
    </div>
  );
}
