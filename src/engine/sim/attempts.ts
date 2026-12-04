import type { AttemptClass, FirstAction } from "./coach";

/** Zapis jednej próby w scenariuszu „Wyjście spod pressingu” (do Progresu). */
export interface Attempt {
  date: string;
  variant: number;
  /** Rodzaj sytuacji (brak = wyjście spod pressingu, starsze zapisy). */
  situation?: string;
  cls: AttemptClass;
  first: FirstAction | null;
  /** Czas straty piłki (s), gdy była. */
  lossAt: number | null;
}

export interface AttemptStats {
  total: number;
  clean: number;
  recovered: number;
  conceded: number;
  /** % udanych wyjść (bez straty) ze wszystkich prób i z ostatnich 5. */
  cleanPct: number;
  lastPct: number | null;
  byVariant: Array<{ variant: number; total: number; clean: number }>;
  /** Wyniki wg rodzaju sytuacji (brak pola w starszych zapisach = wyjście spod pressingu). */
  bySituation: Array<{ situation: string; total: number; clean: number }>;
  /** Trend: ostatnie 10 prób wobec 10 poprzednich (min. 14 prób; różnica co najmniej 10 pp). */
  trend: { dir: "up" | "down" | "flat"; last: number; before: number } | null;
  /** Najczęstsza pierwsza decyzja przy próbach ze stratą (≥ 2 razy), np. „podanie do: Napastnik”. */
  mistake: { text: string; count: number } | null;
}

export function mistakeLabel(a: Attempt, nameOf: (id: string) => string): string {
  const f = a.first;
  if (!f) return "brak decyzji (czas minął)";
  if (f.kind === "pass") return `podanie do: ${nameOf(f.target)}`;
  if (f.kind === "shot") return "strzał z własnej połowy";
  return "strata piłki przed podaniem (za długo z piłką)";
}

export function attemptStats(all: Attempt[], nameOf: (id: string) => string): AttemptStats | null {
  if (!all.length) return null;
  const count = (c: AttemptClass) => all.filter((a) => a.cls === c).length;
  const clean = count("clean");
  const last = all.slice(-5);
  const variants = [...new Set(all.map((a) => a.variant))].sort((a, b) => a - b);
  const groups = new Map<string, number>();
  for (const a of all.filter((x) => x.cls !== "clean")) { const k = mistakeLabel(a, nameOf); groups.set(k, (groups.get(k) ?? 0) + 1); }
  const sits = [...new Set(all.map((a) => a.situation ?? "press"))];
  const pct = (xs: Attempt[]) => Math.round((xs.filter((a) => a.cls === "clean").length / Math.max(1, xs.length)) * 100);
  let trend: AttemptStats["trend"] = null;
  if (all.length >= 14) {
    const l = all.slice(-10), b = all.slice(-20, -10);
    if (b.length >= 4) { const lp = pct(l), bp = pct(b); trend = { dir: lp - bp >= 10 ? "up" : bp - lp >= 10 ? "down" : "flat", last: lp, before: bp }; }
  }
  const top = [...groups.entries()].sort((a, b) => b[1] - a[1])[0];
  return {
    total: all.length, clean, recovered: count("recovered"), conceded: count("conceded"),
    cleanPct: Math.round((clean / all.length) * 100),
    lastPct: last.length >= 3 ? Math.round((last.filter((a) => a.cls === "clean").length / last.length) * 100) : null,
    byVariant: variants.map((v) => ({ variant: v, total: all.filter((a) => a.variant === v).length, clean: all.filter((a) => a.variant === v && a.cls === "clean").length })),
    bySituation: sits.map((x) => ({ situation: x, total: all.filter((a) => (a.situation ?? "press") === x).length, clean: all.filter((a) => (a.situation ?? "press") === x && a.cls === "clean").length })),
    trend,
    mistake: top && top[1] >= 2 ? { text: top[0], count: top[1] } : null,
  };
}
