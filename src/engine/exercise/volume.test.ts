import { describe, expect, it } from "vitest";
import { rule } from "../policy/rules";
import type { ExerciseEvent } from "./history";
import { sprintMetrics, sprintZone, tuneSprint } from "./rx";
import type { Rx } from "./types";
import { weeklySetsByPattern } from "./volume";

const ev = (exerciseId: string, date: string, sets: number): ExerciseEvent => ({ id: exerciseId + date, sessionId: "s", exerciseId, variantVersion: 1, date, planned: null, performed: { sets }, loadConvention: "unknown", source: "plan" });
const sprint = (workM: number, sets = 3, restS = 120): Rx => ({ type: "sprint", reps: 1, runInM: 0, workM, runOutM: 10, intensityBasis: "perceived", sets, restS });

describe("V2 P1: serie na wzorzec i strefy sprintu", () => {
  it("liczy tylko wykonane serie z tygodnia, wg wzorca", () => {
    const r = weeklySetsByPattern([ev("back-squat", "2026-12-07", 4), ev("back-squat", "2026-12-14", 9), ev("glute-bridge", "2026-12-08", 3)], "2026-12-07", "2026-12-14");
    expect(r.find((x) => x.pattern === "squat")?.sets).toBe(4);
    expect(r.find((x) => x.pattern === "hinge")?.sets).toBe(3);
  });
  it("brak zapisu serii nie jest zerem policzonym jako wzorzec", () => {
    expect(weeklySetsByPattern([{ ...ev("back-squat", "2026-12-07", 0) }], "2026-12-07", "2026-12-14")).toEqual([]);
  });
  it("miękki próg ostrzeżenia z rejestru, bez przycinania", () => {
    const max = rule("strength.weeklySets").softMaxPerPattern as number;
    const r = weeklySetsByPattern([ev("back-squat", "2026-12-07", max + 1)], "2026-12-07", "2026-12-14");
    expect(r[0]).toMatchObject({ sets: max + 1, over: true });
  });
  it("sprint lotny ma dłuższą przerwę niż przyspieszenie", () => {
    expect(sprintZone("max_speed")).toBe("fly");
    expect(sprintZone("acceleration")).toBe("accel");
    const o = { level: "intermediate", age: 25 };
    expect((tuneSprint(sprint(30), { ...o, fn: "max_speed" }) as { restS: number }).restS).toBe(rule("sprint.volume").flyRestS);
    expect((tuneSprint(sprint(15), { ...o, fn: "acceleration" }) as { restS: number }).restS).toBe(120);
  });
  it("metryki sprintu rozdzielają strefy i pomijają drille", () => {
    const m = sprintMetrics([{ slot: { fn: "acceleration" }, rx: sprint(15, 4) }, { slot: { fn: "max_speed" }, rx: sprint(30, 2) }, { slot: { fn: "sprint_prep" }, rx: sprint(20, 2) }]);
    expect(m).toMatchObject({ accelM: 60, flyM: 60, curveM: 0 });
  });
});
