import { rnum } from "../policy/rules";
import type { ExerciseEvent } from "./history";
import { VARIANTS } from "./variants";

/** Wzorce liczone do tygodniowych serii siłowych (bieg i skoki mają osobne dawki). */
const COUNTED = new Set(["squat", "hinge", "lunge", "push", "pull", "core", "iso", "carry", "calf"]);

export interface PatternSets { pattern: string; sets: number; over: boolean }

/**
 * Wykonane serie robocze w tygodniu wg wzorca ruchu. Źródło: zapis wykonania (nie plan). Brak zapisu serii = 0 serii policzonych,
 * a nie „brak wzorca w planie". Próg ostrzeżenia to parametr produktu (rejestr), nie norma z badań; bez automatycznego przycinania.
 */
export function weeklySetsByPattern(events: ExerciseEvent[], from: string, to: string): PatternSets[] {
  const max = rnum("strength.weeklySets", "softMaxPerPattern");
  const acc = new Map<string, number>();
  for (const e of events) {
    if (e.date < from || e.date >= to) continue;
    const v = VARIANTS[e.exerciseId];
    if (!v) continue;
    const sets = e.performed?.setLog?.length ?? e.performed?.sets ?? 0;
    if (!sets) continue;
    for (const p of v.movementPatterns) if (COUNTED.has(p)) acc.set(p, (acc.get(p) ?? 0) + sets);
  }
  return [...acc].map(([pattern, sets]) => ({ pattern, sets, over: sets > max })).sort((a, b) => b.sets - a.sets);
}
