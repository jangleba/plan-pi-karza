import { describe, expect, it } from "vitest";
import { randomScenario } from "./scenario";
import { gradeAnswer, nextQuestion, summarizeQuiz } from "./quiz";

describe("quiz IQ", () => {
  it("pytanie ma dobre i złe opcje, a najlepsza jest wśród dobrych", () => {
    const q = nextQuestion(11);
    expect(q.rated.some((r) => r.kept)).toBe(true);
    expect(q.rated.some((r) => !r.kept)).toBe(true);
    expect(q.safe).toContain(q.best);
  });
  it("to samo ziarno daje to samo pytanie (powtarzalne)", () => {
    const a = nextQuestion(5), b = nextQuestion(5);
    expect(a.seed).toBe(b.seed);
    expect(a.best).toBe(b.best);
  });
  it("ocena: najlepsza = 2 pkt, przecięta = 0, brak odpowiedzi = timeout", () => {
    const q = nextQuestion(21);
    expect(gradeAnswer(q, q.best).points).toBe(2);
    const bad = q.rated.find((r) => !r.kept)!;
    const g = gradeAnswer(q, bad.id);
    expect(g.grade).toBe("bad");
    expect(g.points).toBe(0);
    expect(g.steps).toHaveLength(3);
    expect(gradeAnswer(q, null).grade).toBe("timeout");
  });
  it("pozycja zawodnika zmienia rodzaj sytuacji i rolę (bramkarz: rozegranie od bramki, obrońca: stoper lub boczny)", () => {
    const share = (pos: string, kind: string) => { let k = 0; for (let s = 1; s <= 200; s++) if (randomScenario(s, undefined, undefined, pos).situation === kind) k++; return k / 200; };
    expect(share("bramkarz", "keeper")).toBeGreaterThan(share("skrzydlowy", "keeper"));
    expect(share("skrzydlowy", "two_one")).toBeGreaterThan(share("obronca", "two_one"));
    for (let s = 1; s <= 60; s++) {
      const sc = randomScenario(s, undefined, undefined, "obronca");
      if (sc.situation === "press") expect(["stoper", "boczny"]).toContain(sc.role);
    }
  });
  it("podsumowanie: procenty, punkty i najsłabsza sytuacja (min. 3 pytania)", () => {
    const rounds = [
      ...Array.from({ length: 3 }, () => ({ date: "d", situation: "keeper", grade: "bad" as const })),
      ...Array.from({ length: 3 }, () => ({ date: "d", situation: "press", grade: "best" as const })),
    ];
    const s = summarizeQuiz(rounds)!;
    expect(s.bestPct).toBe(50);
    expect(s.points).toBe(6);
    expect(s.maxPoints).toBe(12);
    expect(s.weakest?.situation).toBe("keeper");
    expect(summarizeQuiz([])).toBeNull();
  });
});
