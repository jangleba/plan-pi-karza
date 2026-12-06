import { describe, expect, it } from "vitest";
import { quizInsights, visionInsights, figureEight, median, pursuitRounds, reactionPlan, saccadeTargets, schulteGrid, scoreReaction, summarizeVision, type VisionResult } from "./vision";

describe("wzrok", () => {
  it("skoki wzroku: cele daleko od poprzednich i w obszarze", () => {
    const t = saccadeTargets(7, 60);
    for (let i = 1; i < t.length; i++) expect(Math.hypot(t[i]!.x - t[i - 1]!.x, t[i]!.y - t[i - 1]!.y)).toBeGreaterThanOrEqual(0.3);
    for (const p of t) { expect(p.x).toBeGreaterThanOrEqual(0.1); expect(p.x).toBeLessThanOrEqual(0.9); }
    expect(saccadeTargets(7, 5)).toEqual(saccadeTargets(7, 5));
  });
  it("Schulte: permutacja 1–25", () => {
    const g = schulteGrid(3);
    expect([...g].sort((a, b) => a - b)).toEqual(Array.from({ length: 25 }, (_, i) => i + 1));
  });
  it("plan reakcji: udział zakazów i brak długich serii", () => {
    const p = reactionPlan(11, 24);
    expect(p.filter((x) => !x.go).length).toBe(6);
    let run = 1, max = 1;
    for (let i = 1; i < p.length; i++) { run = p[i]!.go === p[i - 1]!.go ? run + 1 : 1; max = Math.max(max, run); }
    expect(max).toBeLessThanOrEqual(3);
    for (let sd = 1; sd <= 50; sd++) expect(reactionPlan(sd, 24).filter((x) => !x.go).length).toBe(6);
    for (const x of p) { expect(x.delayMs).toBeGreaterThanOrEqual(800); expect(x.delayMs).toBeLessThanOrEqual(1800); }
  });
  it("ocena reakcji", () => {
    const s = scoreReaction([{ go: true, tapMs: 300 }, { go: true, tapMs: 500 }, { go: true, tapMs: null }, { go: false, tapMs: 200 }, { go: false, tapMs: null }]);
    expect(s).toEqual({ medianMs: 400, hits: 2, misses: 1, falseAlarms: 1 });
    expect(scoreReaction([{ go: true, tapMs: null }]).medianMs).toBeNull();
    expect(median([1, 5, 3])).toBe(3);
  });
  it("ósemka mieści się w 0–1", () => {
    for (let t = 0; t < 7; t += 0.1) { const p = figureEight(t); expect(p.x).toBeGreaterThan(0); expect(p.x).toBeLessThan(1); expect(p.y).toBeGreaterThan(0); expect(p.y).toBeLessThan(1); }
  });
  it("rundy śledzenia: poprawna cyfra wśród 4 różnych opcji", () => {
    for (const r of pursuitRounds(5, 8)) { expect(new Set(r.options).size).toBe(4); expect(r.options).toContain(r.digit); }
  });
  it("podsumowanie: rekord zależy od kierunku skali, trend po 6 próbach", () => {
    const mk = (kind: VisionResult["kind"], score: number): VisionResult => ({ date: "2026-01-01", kind, score, detail: "" });
    const s = summarizeVision([mk("schulte", 40), mk("schulte", 30), mk("schulte", 35), mk("schulte", 33), mk("schulte", 31), mk("schulte", 29), mk("saccade", 20)]);
    const sch = s.find((x) => x.kind === "schulte")!;
    expect(sch.best.score).toBe(29); expect(sch.trend).toBe("up");
    expect(s.find((x) => x.kind === "saccade")!.trend).toBeNull();
  });
  it("wnioski: każde ćwiczenie ma komentarz, reakcja ostrzega przed dotknięciem na czerwone", () => {
    for (const k of ["saccade", "pursuit", "reaction", "memory", "schulte"] as const) expect(visionInsights(k, 10, { hits: 10, misses: 2, n: 6, errors: 1, falseAlarms: 0 }, null).length).toBeGreaterThanOrEqual(2);
    expect(visionInsights("reaction", 400, { misses: 0, falseAlarms: 2 }, 380).join(" ")).toContain("czerwonym");
    expect(visionInsights("schulte", 25, { errors: 0 }, 30).join(" ")).toContain("rekord");
    expect(quizInsights([{ situation: "press", grade: "timeout" }, { situation: "press", grade: "bad" }], (s) => s).length).toBe(2);
  });
});
