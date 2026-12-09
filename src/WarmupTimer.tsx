import { useEffect, useRef, useState } from "react";
import { Overlay } from "./Overlay";
import type { WarmStep } from "./engine/warmup";

/** Rozgrzewka krok po kroku z odliczaniem: nazwa, czas, co dalej. Ekran nie wygasa dzięki Wake Lock (gdy dostępny). */
export function WarmupTimer({ steps, onClose }: { steps: WarmStep[]; onClose: () => void }) {
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(steps[0]?.seconds ?? 0);
  const [paused, setPaused] = useState(false);
  const done = i >= steps.length;
  const lock = useRef<{ release: () => Promise<void> } | null>(null);

  useEffect(() => {
    (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request("screen").then((l) => { lock.current = l; }).catch(() => {});
    return () => { lock.current?.release().catch(() => {}); };
  }, []);

  useEffect(() => {
    if (done || paused) return;
    const id = setInterval(() => setLeft((l) => l - 1), 1000);
    return () => clearInterval(id);
  }, [done, paused, i]);

  useEffect(() => {
    if (done || left > 0) return;
    try { navigator.vibrate?.(60); } catch { /* brak wibracji */ }
    const n = i + 1;
    setI(n); setLeft(steps[n]?.seconds ?? 0);
  }, [left]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (n: number) => { setI(n); setLeft(steps[n]?.seconds ?? 0); };
  const step = steps[i];
  return (
    <Overlay>
      <div className="bw-sheet fixed inset-0 z-50 flex select-none flex-col bg-card p-4 pb-8">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-semibold">Rozgrzewka</h2><button onClick={onClose} className="text-sm text-muted">Zamknij</button></div>
        {!done && step && (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <p className="text-sm text-muted">Krok {i + 1} z {steps.length}</p>
            <p className="mt-3 px-4 text-[22px] font-semibold leading-snug">{step.label}</p>
            {step.perSide && <p className="mt-1 text-sm text-muted">Połowa czasu na jedną stronę, potem zmiana.</p>}
            <p className="mt-6 text-[88px] font-semibold leading-none tabular-nums">{Math.max(0, left)}</p>
            <p className="text-sm text-muted">s</p>
            {steps[i + 1] && <p className="mt-6 text-sm text-muted">Dalej: {steps[i + 1]!.label}</p>}
            <div className="mt-8 grid w-full max-w-xs grid-cols-3 gap-2">
              <button onClick={() => go(Math.max(0, i - 1))} className="rounded-2xl bg-canvas py-3.5 text-sm">Wstecz</button>
              <button onClick={() => setPaused(!paused)} className="rounded-2xl bw-grad py-3.5 text-sm font-medium">{paused ? "Wznów" : "Pauza"}</button>
              <button onClick={() => go(i + 1)} className="rounded-2xl bg-canvas py-3.5 text-sm">Dalej</button>
            </div>
          </div>
        )}
        {done && (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <p className="text-[22px] font-semibold">Rozgrzewka gotowa</p>
            <p className="mt-2 text-sm text-muted">Przejdź do głównej części sesji.</p>
            <button onClick={onClose} className="mt-6 w-full max-w-xs rounded-2xl bw-grad py-4 text-base font-medium">Wróć do sesji</button>
          </div>
        )}
      </div>
    </Overlay>
  );
}
