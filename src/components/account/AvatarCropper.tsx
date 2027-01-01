'use client';

import { useEffect, useRef, useState } from 'react';
import { AVATAR_SIDE, clampCrop, drawCrop, toAvatarBlob, type Crop } from '@/lib/avatar';

/** Finestra per sistemare la foto profilo: si trascina, si ingrandisce e si vede subito il risultato. */
export default function AvatarCropper({
  image,
  onCancel,
  onSave,
}: {
  image: ImageBitmap;
  onCancel: () => void;
  onSave: (blob: Promise<Blob>) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);

  const short = Math.min(image.width, image.height);
  const long = Math.max(image.width, image.height);
  // da «tutta dentro il riquadro» a 4 volte il riempimento
  const min = AVATAR_SIDE / long;
  const fill = AVATAR_SIDE / short;
  const max = fill * 4;

  const [crop, setCrop] = useState<Crop>({ scale: fill, x: 0, y: 0 });

  const update = (next: (c: Crop) => Crop) =>
    setCrop((c) => {
      const n = next(c);
      return clampCrop(image, { ...n, scale: Math.min(max, Math.max(min, n.scale)) });
    });

  const zoom = (scale: number) =>
    // il punto al centro del riquadro resta fermo
    update((c) => ({ scale, x: (c.x * scale) / c.scale, y: (c.y * scale) / c.scale }));

  useEffect(() => {
    if (!canvas.current || !preview.current) return;
    drawCrop(canvas.current, image, crop);
    const ctx = preview.current.getContext('2d')!;
    ctx.clearRect(0, 0, preview.current.width, preview.current.height);
    ctx.drawImage(canvas.current, 0, 0, preview.current.width, preview.current.height);
  }, [image, crop]);

  // la rotella serve allo zoom: la pagina sotto non deve scorrere
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = before;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drag.current) return;
    // dai pixel dello schermo a quelli del riquadro
    const ratio = AVATAR_SIDE / e.currentTarget.getBoundingClientRect().width;
    const dx = (e.clientX - drag.current.x) * ratio;
    const dy = (e.clientY - drag.current.y) * ratio;
    drag.current = { x: e.clientX, y: e.clientY };
    update((c) => ({ ...c, x: c.x + dx, y: c.y + dy }));
  }

  function nudge(e: React.KeyboardEvent) {
    const step = AVATAR_SIDE / 50;
    const delta: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const d = delta[e.key];
    if (!d) return;
    e.preventDefault();
    update((c) => ({ ...c, x: c.x + d[0], y: c.y + d[1] }));
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sistema la foto"
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
    >
      <div className="card p-4 w-full max-w-sm max-h-full overflow-y-auto space-y-4">
        <h2 className="text-lg font-medium text-slate-100">Sistema la foto</h2>
        <canvas
          ref={canvas}
          width={AVATAR_SIDE}
          height={AVATAR_SIDE}
          tabIndex={0}
          aria-label="Anteprima: trascina o usa le frecce per spostare la foto"
          onKeyDown={nudge}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerMove={move}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          onWheel={(e) => zoom(crop.scale * (e.deltaY < 0 ? 1.08 : 1 / 1.08))}
          className="block mx-auto w-full max-w-[18rem] aspect-square rounded-2xl border border-base-600 bg-base-900 cursor-move touch-none"
        />
        <label className="flex items-center gap-3 text-xs text-slate-400">
          Zoom
          <input
            type="range"
            min={0}
            max={1}
            step={0.001}
            // scala logaritmica: lo zoom si regola con la stessa precisione da piccolo e da grande
            value={Math.log(crop.scale / min) / Math.log(max / min)}
            onChange={(e) => zoom(min * Math.pow(max / min, Number(e.target.value)))}
            className="flex-1 accent-accent-500"
          />
        </label>
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <canvas ref={preview} width={96} height={96} aria-hidden="true" className="w-8 h-8 rounded-lg bg-base-800" />
          Così si vedrà nel menu e nei commenti
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onCancel} className="btn-secondary">
            Annulla
          </button>
          <button
            type="button"
            onClick={() => canvas.current && onSave(toAvatarBlob(canvas.current))}
            className="btn-primary"
          >
            Salva foto
          </button>
        </div>
      </div>
    </div>
  );
}
