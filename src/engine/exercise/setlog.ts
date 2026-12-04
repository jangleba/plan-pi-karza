import { estimate1RM, type Suggestion } from "../progress";

/** Opcjonalny zapis serii: powtórzenia, kg i zapas powtórzeń (RIR 0–3, 3 = „3 lub więcej”). Szybki zapis ciężaru i potwierdzenie działają bez tego. */
export interface PerformedSet { reps?: number; kg?: number; rir?: number }

export const cleanSets = (sets: PerformedSet[] | undefined): PerformedSet[] =>
  (sets ?? []).filter((s) => (s.reps ?? 0) > 0 || (s.kg ?? 0) > 0 || s.rir !== undefined)
    .map((s) => ({ ...(s.reps && s.reps > 0 ? { reps: Math.round(s.reps) } : {}), ...(s.kg && s.kg > 0 ? { kg: s.kg } : {}), ...(s.rir !== undefined ? { rir: Math.max(0, Math.min(3, Math.round(s.rir))) } : {}) }));

/**
 * Maksimum szacujemy z serii tylko wtedy, gdy znamy zapas powtórzeń (powtórzenia + RIR). Samo potwierdzenie planowanych powtórzeń
 * nie dowodzi dojścia do granicy możliwości, więc bez RIR zwracamy null. RIR „3+” to dolne ograniczenie, więc takiej serii nie używamy.
 */
export function estimate1RMFromSets(sets: PerformedSet[]): number | null {
  let best: number | null = null;
  for (const s of cleanSets(sets)) {
    if (!s.kg || !s.reps || s.rir === undefined || s.rir >= 3) continue;
    const e = estimate1RM(s.kg, s.reps + s.rir);
    if (best === null || e > best) best = e;
  }
  return best;
}

/**
 * Korekta propozycji o zapis serii: seria do upadku przed ostatnią, mniej powtórzeń niż w planie albo brak zapasu na wszystkich seriach
 * blokują zwiększenie ciężaru (zostaje „zostań / obniż / zmień / pomiń”). Propozycja nigdy nie rośnie od samego RIR.
 */
export function adjustForSets(sug: Suggestion, sets: PerformedSet[], o: { plannedReps: number; lastSetToFailure?: boolean; /** Górna granica zakresu (hipertrofia): ciężar rośnie dopiero, gdy wszystkie serie dobiją do niej. */ topReps?: number }): Suggestion {
  const s = cleanSets(sets);
  if (!s.length || !sug.options.includes("raise")) return sug;
  if (o.topReps && s.some((x) => x.reps === undefined || x.reps < o.topReps!))
    return { ...sug, to: sug.from, options: sug.options.filter((c) => c !== "raise"), text: `Dobij do ${o.topReps} powtórzeń we wszystkich seriach, potem dodaj ciężar – na razie ciężar zostaje.` };
  const early = s.slice(0, -1).some((x) => x.rir === 0);
  const lastFail = s.length > 0 && s[s.length - 1]!.rir === 0 && !o.lastSetToFailure;
  const short = s.some((x) => x.reps !== undefined && x.reps < o.plannedReps);
  if (!early && !lastFail && !short) return sug;
  const why = short ? "Mniej powtórzeń niż w planie" : early ? "Seria do upadku przed ostatnią" : "Ostatnia seria do upadku, a plan zakładał zapas";
  return { ...sug, to: sug.from, options: sug.options.filter((c) => c !== "raise"), text: `${why} – ciężar zostaje bez zmian.` };
}
