import type { ReactNode } from 'react';

/** Disposizione del gioco: slot speciali al centro in alto, gli altri in righe da quattro; statistiche di lato. */
export default function ModLayout({
  summary,
  special,
  normal,
  footer,
}: {
  summary: ReactNode;
  special: ReactNode[];
  normal: ReactNode[];
  footer?: ReactNode;
}) {
  return (
    <div className="grid md:grid-cols-[13rem_minmax(0,1fr)] gap-4 items-start">
      {summary}
      <div className="space-y-4 order-first md:order-none">
        {special.length > 0 && (
          <div className="flex flex-wrap justify-center gap-3 [&>*]:w-[calc(50%-0.375rem)] sm:[&>*]:w-[calc(25%-0.5625rem)]">
            {special}
          </div>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">{normal}</div>
        {footer}
      </div>
    </div>
  );
}
