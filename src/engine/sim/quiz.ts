import { coachSteps, rateOptions, type CoachStep, type OptionResult } from "./coach";
import { randomScenario, SITUATIONS } from "./scenario";
import type { Situation, World } from "./types";

/**
 * Quiz bez grania: ta sama symulacja co w IQ, ale bez 3D i joysticka. Pokazujemy układ w chwili decyzji, a zawodnik wskazuje, komu zagra.
 * Poprawna odpowiedź wynika z `rateOptions` (czy piłka zostaje u nas przez 6 s), nie z ręcznie wpisanego klucza.
 */
export interface QuizQuestion {
  seed: number;
  situation: Situation;
  role: string;
  title: string;
  prompt: string;
  world: World;
  rated: OptionResult[];
  /** Najlepsza opcja (piłka zostaje u nas i jest najdalej do przodu). */
  best: string;
  /** Opcje, które też są dobre (piłka zostaje u nas). */
  safe: string[];
}

export type QuizGrade = "best" | "ok" | "bad" | "timeout";
export interface QuizAnswer { grade: QuizGrade; points: 0 | 1 | 2; chosen: OptionResult | null; steps: CoachStep[] }

const PROMPT: Record<Situation, string> = {
  press: "Naciska Cię dwóch napastników. Komu podasz?",
  counter: "Odbiór i rywal rozciągnięty. Komu podasz?",
  keeper: "Wznawiasz grę spod bramki, rywal naciska. Komu podasz?",
  two_one: "2 na 1 na skrzydle. Komu podasz?",
};

/** Pytanie z ziarna: tylko takie, w którym jest co najmniej jedno dobre i jedno złe podanie (żeby wybór miał znaczenie). Zwraca null, gdy ziarno się nie nadaje. */
export function questionFromSeed(seed: number, position?: string, avoidSituation?: Situation): QuizQuestion | null {
  const sc = randomScenario(seed, undefined, avoidSituation, position);
  const rated = rateOptions(sc.world);
  const safe = rated.filter((r) => r.kept);
  if (safe.length === 0 || safe.length === rated.length) return null;
  return {
    seed, situation: sc.situation, role: sc.role, title: SITUATIONS.find((x) => x.id === sc.situation)!.title, prompt: PROMPT[sc.situation],
    world: sc.world, rated, best: safe[0]!.id, safe: safe.map((r) => r.id),
  };
}

/** Kolejne pytanie: szuka ziarna od `from`, maks. 40 prób. */
export function nextQuestion(from: number, position?: string, avoidSituation?: Situation): QuizQuestion {
  for (let i = 0; i < 40; i++) {
    const q = questionFromSeed(from + i * 7919, position, avoidSituation);
    if (q) return q;
  }
  // awaria zabezpieczająca: pierwsze ziarno bez filtra
  const sc = randomScenario(from, undefined, avoidSituation, position);
  const rated = rateOptions(sc.world);
  return { seed: from, situation: sc.situation, role: sc.role, title: SITUATIONS.find((x) => x.id === sc.situation)!.title, prompt: PROMPT[sc.situation], world: sc.world, rated, best: rated[0]!.id, safe: rated.filter((r) => r.kept).map((r) => r.id) };
}

export function gradeAnswer(q: QuizQuestion, targetId: string | null): QuizAnswer {
  const nameOf = (id: string) => q.world.agents.find((a) => a.id === id)?.name ?? id;
  const chosen = targetId ? q.rated.find((r) => r.id === targetId) ?? null : null;
  const grade: QuizGrade = !chosen ? "timeout" : chosen.id === q.best || (chosen.kept && (q.rated.find((r) => r.id === q.best)?.gain ?? 0) - chosen.gain < 3) ? "best" : chosen.kept ? "ok" : "bad";
  const points = grade === "best" ? 2 : grade === "ok" ? 1 : 0;
  const steps = coachSteps({
    variant: 0, situation: q.situation, rated: q.rated, nameOf, loss: chosen && !chosen.kept && chosen.lostAt !== null ? { t: chosen.lostAt, by: chosen.lostBy ?? "" } : null,
    first: targetId ? { kind: "pass", target: targetId, t: 0 } : null, cls: grade === "best" || grade === "ok" ? "clean" : "conceded",
  });
  return { grade, points, chosen, steps };
}

export interface QuizRound { date: string; situation: string; grade: QuizGrade }
export interface QuizSummary { total: number; bestPct: number; safePct: number; points: number; maxPoints: number; weakest: { situation: string; title: string; pct: number } | null }

export function summarizeQuiz(rounds: QuizRound[]): QuizSummary | null {
  if (!rounds.length) return null;
  const safe = rounds.filter((r) => r.grade === "best" || r.grade === "ok").length;
  const best = rounds.filter((r) => r.grade === "best").length;
  const by = new Map<string, { n: number; ok: number }>();
  for (const r of rounds) { const e = by.get(r.situation) ?? { n: 0, ok: 0 }; e.n++; if (r.grade === "best" || r.grade === "ok") e.ok++; by.set(r.situation, e); }
  const weak = [...by.entries()].filter(([, e]) => e.n >= 3).map(([s, e]) => ({ situation: s, pct: Math.round((e.ok / e.n) * 100) })).sort((a, b) => a.pct - b.pct)[0];
  return {
    total: rounds.length, bestPct: Math.round((best / rounds.length) * 100), safePct: Math.round((safe / rounds.length) * 100),
    points: best * 2 + (safe - best), maxPoints: rounds.length * 2,
    weakest: weak && weak.pct < 100 ? { ...weak, title: SITUATIONS.find((x) => x.id === weak.situation)?.title ?? weak.situation } : null,
  };
}
