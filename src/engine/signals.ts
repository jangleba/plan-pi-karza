import { rng } from "./vision";

/**
 * Sygnały do ćwiczeń reakcji i podwójnych zadań (piłka + sygnał): kolor to polecenie, regułę losujemy na każdą serię.
 * Czysta logika bez ekranu; interfejs w `src/SignalTrainer.tsx`.
 */
export type SignalMode = "colors" | "arrows" | "digits";
export type Action = "left" | "right" | "forward" | "back";

export const SIGNAL_COLORS = [
  { id: "red", name: "Czerwony", hex: "#d9453d", freq: 330 },
  { id: "yellow", name: "Żółty", hex: "#f2c230", freq: 440 },
  { id: "green", name: "Zielony", hex: "#35a86a", freq: 554 },
  { id: "blue", name: "Niebieski", hex: "#3b78d0", freq: 660 },
] as const;
export const ACTION_LABEL: Record<Action, string> = { left: "w lewo", right: "w prawo", forward: "do przodu", back: "do tyłu" };
export const ARROW_OF: Record<Action, string> = { left: "←", right: "→", forward: "↑", back: "↓" };
const ACTIONS: Action[] = ["left", "right", "forward", "back"];

export interface Rule { map: Record<string, Action> }
/** Losowa reguła „kolor = kierunek”: każdy kierunek dokładnie raz. Kolejna seria zawsze ma inną regułę niż poprzednia. */
export function makeRule(seed: number, prev?: Rule): Rule {
  const r = rng(seed);
  for (let t = 0; t < 30; t++) {
    const a = [...ACTIONS];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; }
    const map: Record<string, Action> = {};
    SIGNAL_COLORS.forEach((c, i) => { map[c.id] = a[i]!; });
    if (!prev || SIGNAL_COLORS.some((c) => map[c.id] !== prev.map[c.id])) return { map };
  }
  return { map: Object.fromEntries(SIGNAL_COLORS.map((c, i) => [c.id, ACTIONS[(i + 1) % 4]!])) };
}

export interface Cue { colorId: string; action: Action; digit: number }
/** Ciąg sygnałów serii: bez dwóch takich samych pod rząd, kierunki rozłożone równomiernie. */
export function cueSeries(seed: number, rule: Rule, n: number): Cue[] {
  const r = rng(seed);
  const out: Cue[] = [];
  let prev = -1;
  for (let i = 0; i < n; i++) {
    let k = Math.floor(r() * 4);
    if (k === prev) k = (k + 1 + Math.floor(r() * 3)) % 4;
    prev = k;
    const c = SIGNAL_COLORS[k]!;
    out.push({ colorId: c.id, action: rule.map[c.id]!, digit: 1 + Math.floor(r() * 5) });
  }
  return out;
}

export interface SignalResult { date: string; mode: SignalMode; dual: boolean; series: number; cues: number; correct: number | null; everyS: number }
export interface SignalSummary { sessions: number; cues: number; accuracyPct: number | null; lastAccuracyPct: number | null }

/** Podsumowanie: skuteczność liczona tylko z sesji z liczeniem poprawnych reakcji (zadanie podwójne). */
export function summarizeSignals(rs: SignalResult[]): SignalSummary | null {
  if (!rs.length) return null;
  const scored = rs.filter((r) => r.correct !== null && r.cues > 0);
  const pct = (xs: SignalResult[]) => (xs.length ? Math.round((xs.reduce((a, r) => a + r.correct!, 0) / xs.reduce((a, r) => a + r.cues, 0)) * 100) : null);
  return { sessions: rs.length, cues: rs.reduce((a, r) => a + r.cues, 0), accuracyPct: pct(scored), lastAccuracyPct: scored.length ? pct(scored.slice(-1)) : null };
}

/** Wnioski po sesji sygnałów. */
export function signalInsights(r: SignalResult, prevPct: number | null): string[] {
  const out: string[] = [];
  if (r.correct === null) { out.push(`${r.cues} sygnałów w ${r.series} seriach, reakcja co ${r.everyS} s.`); out.push("Następnym razem włącz liczenie poprawnych reakcji (ktoś odhacza Dobrze / Błąd), żeby widzieć postęp."); return out; }
  const pct = Math.round((r.correct / Math.max(1, r.cues)) * 100);
  out.push(`Poprawnie ${r.correct} z ${r.cues} (${pct}%).`);
  if (pct < 70) out.push(`Za dużo pomyłek: wydłuż odstęp do ${Math.min(6, r.everyS + 1)} s albo zacznij bez piłki, a dopiero potem z piłką.`);
  else if (pct >= 90) out.push(`Bardzo dobrze. Skróć odstęp do ${Math.max(1, r.everyS - 0.5)} s albo dodaj piłkę lub kierunek.`);
  else out.push("Dobry poziom. Powtórz ten sam odstęp, aż skuteczność przekroczy 90%.");
  if (prevPct !== null) out.push(pct > prevPct ? `Lepiej niż ostatnio (${prevPct}%).` : pct < prevPct ? `Gorzej niż ostatnio (${prevPct}%): to normalne przy zmęczeniu, sprawdź sen i obciążenie tygodnia.` : "Tak samo jak ostatnio.");
  return out;
}
