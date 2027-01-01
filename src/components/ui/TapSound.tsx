'use client';

import { useRef } from 'react';

const TAPS = 10;
const MAX_PAUSE_MS = 1500;

/** Easter egg: riproduce un audio dopo 10 tocchi ravvicinati sul contenuto. */
export default function TapSound({ src, children }: { src: string; children: React.ReactNode }) {
  const count = useRef(0);
  const last = useRef(0);
  const audio = useRef<HTMLAudioElement | null>(null);

  function onClick() {
    const now = Date.now();
    count.current = now - last.current > MAX_PAUSE_MS ? 1 : count.current + 1;
    last.current = now;
    if (count.current < TAPS) return;

    count.current = 0;
    audio.current ??= new Audio(src);
    audio.current.currentTime = 0;
    // se il browser blocca l'audio non succede niente
    void audio.current.play().catch(() => {});
  }

  return (
    <span onClick={onClick} className="select-none touch-manipulation">
      {children}
    </span>
  );
}
