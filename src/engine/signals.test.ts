import { describe, expect, it } from "vitest";
import { ACTION_LABEL, cueSeries, makeRule, signalInsights, summarizeSignals, type SignalResult } from "./signals";

describe("sygnały", () => {
  it("reguła używa każdego kierunku raz i zmienia się między seriami", () => {
    let prev = makeRule(1);
    for (let s = 2; s < 40; s++) {
      const r = makeRule(s, prev);
      expect(new Set(Object.values(r.map)).size).toBe(4);
      expect(JSON.stringify(r.map)).not.toBe(JSON.stringify(prev.map));
      prev = r;
    }
    expect(Object.keys(ACTION_LABEL)).toHaveLength(4);
  });
  it("ciąg bez powtórzeń pod rząd i zgodny z regułą", () => {
    const rule = makeRule(5);
    const c = cueSeries(9, rule, 40);
    for (let i = 1; i < c.length; i++) expect(c[i]!.colorId).not.toBe(c[i - 1]!.colorId);
    for (const x of c) expect(x.action).toBe(rule.map[x.colorId]);
  });
  it("podsumowanie i wnioski liczą skuteczność tylko z sesji z liczeniem", () => {
    const mk = (correct: number | null, cues = 20): SignalResult => ({ date: "d", mode: "colors", dual: correct !== null, series: 4, cues, correct, everyS: 3 });
    expect(summarizeSignals([])).toBeNull();
    const s = summarizeSignals([mk(null), mk(10), mk(18)])!;
    expect(s.accuracyPct).toBe(70); expect(s.lastAccuracyPct).toBe(90);
    expect(signalInsights(mk(10), null).join(" ")).toContain("wydłuż");
    expect(signalInsights(mk(19), 80).join(" ")).toContain("Skróć");
    expect(signalInsights(mk(null), null).join(" ")).toContain("liczenie");
  });
});
