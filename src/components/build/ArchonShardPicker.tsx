'use client';

import { useState } from 'react';
import {
  CUSTOM_EFFECT,
  SHARD_COLORS,
  SHARD_EFFECTS,
  buildShardSummary,
  emptyShard,
  parseShards,
  type ShardColor,
  type ShardRow,
} from '@/lib/archonShards';
import { ShardIcon } from '@/components/build/ArchonShards';

export default function ArchonShardPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (summary: string) => void;
}) {
  // Il database salva solo il testo: all'apertura si rilegge, e si riscrive soltanto se l'utente cambia qualcosa.
  const [rows, setRows] = useState<ShardRow[]>(() => parseShards(value));

  function change(next: ShardRow[]) {
    setRows(next);
    onChange(buildShardSummary(next));
  }

  function addRow() {
    change([...rows, emptyShard()]);
  }

  function removeRow(id: string) {
    change(rows.filter((r) => r.id !== id));
  }

  function update(id: string, patch: Partial<ShardRow>) {
    change(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  function handleColorChange(id: string, color: ShardColor) {
    update(id, { color, effect: SHARD_EFFECTS[color][0] });
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <label className="text-sm text-slate-300">
          Archon Shards consigliate <span className="text-slate-500">(solo Warframe)</span>
        </label>
        <button onClick={addRow} className="text-xs text-accent-400 hover:text-accent-300">
          + Aggiungi shard
        </button>
      </div>

      <div className="space-y-4 sm:space-y-2">
        {rows.map((r) => (
          <div key={r.id} className="grid grid-cols-12 gap-2 items-center">
            {r.raw !== undefined ? (
              <span className="col-span-10 sm:col-span-11 text-sm text-slate-300 break-words">{r.raw}</span>
            ) : (
              <>
                <div className="col-span-4 sm:col-span-2 flex flex-col sm:flex-row items-center gap-1 min-w-0">
                  <ShardIcon color={r.color} tauforged={r.tauforged} />
                  <select
                    className="input-base min-w-0 !text-xs"
                    value={r.color}
                    onChange={(e) => handleColorChange(r.id, e.target.value as ShardColor)}
                  >
                    {SHARD_COLORS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <select
                  className={`input-base !text-xs ${
                    r.effect === CUSTOM_EFFECT ? 'col-span-8 sm:col-span-3' : 'col-span-8 sm:col-span-6'
                  }`}
                  value={r.effect}
                  onChange={(e) => update(r.id, { effect: e.target.value })}
                >
                  {SHARD_EFFECTS[r.color].map((eff) => (
                    <option key={eff} value={eff}>
                      {eff}
                    </option>
                  ))}
                  <option value={CUSTOM_EFFECT}>{CUSTOM_EFFECT}</option>
                </select>
                {r.effect === CUSTOM_EFFECT && (
                  <input
                    className="input-base col-span-12 sm:col-span-3 !text-xs"
                    placeholder="Effetto personalizzato"
                    value={r.customEffect}
                    onChange={(e) => update(r.id, { customEffect: e.target.value })}
                  />
                )}
                <input
                  className="input-base col-span-3 sm:col-span-1 !text-xs"
                  type="number"
                  min={1}
                  max={5}
                  value={r.quantity}
                  onChange={(e) => update(r.id, { quantity: e.target.value })}
                  title="Quantità"
                />
                <label className="col-span-7 sm:col-span-2 flex items-center gap-1 text-xs sm:text-[10px] text-slate-400">
                  <input
                    type="checkbox"
                    checked={r.tauforged}
                    onChange={(e) => update(r.id, { tauforged: e.target.checked })}
                  />
                  Tauforged
                </label>
              </>
            )}
            <button
              onClick={() => removeRow(r.id)}
              className="col-span-2 sm:col-span-1 text-slate-500 hover:text-red-400 text-sm"
            >
              ✕
            </button>
          </div>
        ))}
        {rows.length === 0 && (
          <p className="text-xs text-slate-600">Nessuna Archon Shard aggiunta.</p>
        )}
      </div>
    </div>
  );
}
