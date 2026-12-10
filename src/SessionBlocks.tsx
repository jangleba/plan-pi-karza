import { useState } from "react";
import { WarmupTimer } from "./WarmupTimer";
import { warmupSteps, warmupTotalMin } from "./engine/warmup";
import { EXERCISES, choiceNote, displayName, estimatedRM, isLoaded } from "./engine";
import type { Block, WeightLog } from "./engine";

const LETTERS = "abcdefghijkl".split("");

/** Podpis pod nagłówkiem bloku: jak wykonać ćwiczenia z bloku. */
export function blockHint(count: number, mode: "alternate" | "sequence"): string | null {
  if (count < 2) return null;
  const chain = LETTERS.slice(0, count).join(" → ");
  return mode === "alternate" ? `Na zmianę: ${chain}` : `Po kolei: ${chain}`;
}

interface Props {
  blocks: Block[];
  mode: "alternate" | "sequence";
  log: WeightLog;
  weights: Record<string, string>;
  onWeight: (key: string, value: string) => void;
  onOpen?: (exerciseId: string, note?: string) => void;
  /** Zmiana ćwiczenia (zamiana, usunięcie) – dostępne tylko dla pozycji z identyfikatorem. */
  onChange?: (itemId: string) => void;
}

/** Sesja jako ponumerowane bloki trenera: nagłówek, literki a / b / c, jedna linia „jak robić”. */
/** Przerwa między seriami: 90 s → „1,5 min”, 180 s → „3 min”, 45 s → „45 s”. */
const restLabel = (s: number): string => (s < 60 ? `${s} s` : `${(s / 60).toString().replace(".", ",")} min`);

export function SessionBlocks({ blocks, mode, log, weights, onWeight, onOpen, onChange }: Props) {
  const [warm, setWarm] = useState<number | null>(null);
  return (
    <ol className="mt-4 flex flex-col gap-4">
      {blocks.map((b, bi) => {
        const hint = blockHint(b.items.length, b.title === "Warm-up" || b.title === "Cool-down" ? "sequence" : mode);
        return (
          <li key={bi}>
            <div className="mb-1.5 flex items-baseline justify-between px-1">
              <h3 className="text-xs font-medium uppercase tracking-wide text-muted">
                <span className="tabular-nums">{bi + 1}</span> · {b.title ?? "Blok"}
              </h3>
              {hint && <span className="text-xs text-muted">{hint}</span>}
            </div>
            {(b.title === "Warm-up" || b.title === "Cool-down") && b.items.length > 0 && (
              <button onClick={() => setWarm(bi)} className="mb-1.5 ml-1 text-xs font-medium text-accent">Start z licznikiem (ok. {warmupTotalMin(warmupSteps(b.items, displayName))} min)</button>
            )}
            {warm === bi && (b.title === "Warm-up" || b.title === "Cool-down") && <WarmupTimer steps={warmupSteps(b.items, displayName)} onClose={() => setWarm(null)} />}
            <div className="rounded-2xl bg-canvas p-3">
              {b.items.map((i, ii) => {
                const e = EXERCISES[i.exerciseId];
                const key = i.id ?? `${bi}-${ii}`;
                const prev = log[i.exerciseId];
                const placeholder = prev ? String(prev.next ?? prev.kg) : "kg";
                const rm = estimatedRM(prev); // tylko z potwierdzonego wykonania wszystkich powtórzeń
                const target = i.pctRM && rm ? Math.round(rm * ((i.pctRM[0] + i.pctRM[1]) / 200) * 2) / 2 : null;
                const many = b.items.length > 1;
                return (
                  <div key={key} className="flex items-center justify-between gap-3 py-1.5">
                    <button type="button" onClick={() => onOpen?.(i.exerciseId, i.note)} className="flex min-w-0 flex-1 items-start gap-2.5 text-left">
                      {many && <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-hairline/80 text-[11px] font-medium text-muted">{LETTERS[ii]}</span>}
                      <span className="min-w-0">
                        <span className="block text-sm font-medium">{displayName(i.exerciseId)}</span>
                        <span className="block text-xs text-muted">
                          {i.sets} × {i.reps}
                          {i.pctRM ? ` · ${i.pctRM[0]}–${i.pctRM[1]}% maks.${target ? ` (≈ ${target} kg, orientacyjnie)` : ""}` : ""}
                          {i.restS ? ` · przerwa ${restLabel(i.restS)}` : ""}
                          {i.note ? ` · ${i.note}` : ""}
                        </span>
                        {i.prevention && <span className="block text-xs text-muted">Ćwiczenie prewencyjne (tył uda lub przywodziciele). To trening, nie gwarancja uniknięcia urazu.</span>}
                        {i.needsConfirm && <span className="block text-xs text-ink/80">{i.confirmNote ?? "naucz się pod okiem trenera"}</span>}
                        {!prev && isLoaded(i.exerciseId) && <span className="block text-xs text-muted">Pierwszy raz: zacznij lekko, 2–3 powtórzenia w zapasie.</span>}
                        {choiceNote(prev) && <span className="block text-xs text-ink/80">{choiceNote(prev)}</span>}
                      </span>
                    </button>
                    {i.id && onChange && (
                      <button type="button" onClick={() => onChange(i.id!)} className="shrink-0 rounded-lg bg-card px-2 py-1.5 text-xs text-muted" aria-label={`Zmień: ${displayName(i.exerciseId)}`}>Zmień</button>
                    )}
                    {isLoaded(i.exerciseId) && (
                      <input
                        inputMode="decimal"
                        placeholder={placeholder}
                        value={weights[key] ?? ""}
                        onChange={(ev) => onWeight(key, ev.target.value)}
                        className="w-16 rounded-lg bg-card px-2 py-1.5 text-right text-sm outline-none"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
