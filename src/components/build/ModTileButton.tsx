'use client';

import { useState, type ComponentProps } from 'react';
import ModCard, { ModTile } from './ModCard';
import ModDialog from './ModDialog';

/** Nella scheda della build: la mod è chiusa e toccandola si apre. */
export default function ModTileButton({ note, ...tile }: ComponentProps<typeof ModTile> & { note?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Apri ${tile.name}`}
        className="block w-full rounded transition hover:brightness-125"
      >
        <ModTile {...tile} />
      </button>
      {open && (
        <ModDialog label={tile.name} onClose={() => setOpen(false)} className="max-w-xs">
          <div className="overflow-y-auto p-4 space-y-3 text-center text-sm">
            <ModCard name={tile.name} mod={tile.mod} atragraph={tile.atragraph} />
            {tile.mod && tile.rank !== undefined && (
              <p className="text-slate-300">
                Grado {tile.rank}/{tile.mod.maxRank}
                {tile.rank < tile.mod.maxRank && (
                  <span className="block text-xs text-slate-500">
                    La carta mostra i valori al grado massimo.
                  </span>
                )}
              </p>
            )}
            {note && <p className="text-slate-300 break-words">{note}</p>}
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary w-full">
              Chiudi
            </button>
          </div>
        </ModDialog>
      )}
    </>
  );
}
