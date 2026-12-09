import { expect, it } from "vitest";
import { warmupSteps, warmupTotalMin } from "./warmup";
it("kroki rozgrzewki: 40 s, a 60 s dla ćwiczeń na obie strony; łączny czas w minutach", () => {
  const s = warmupSteps([{ exerciseId: "a", reps: "8" }, { exerciseId: "b", reps: "8 / nogę" }, { exerciseId: "c", reps: "6 / stronę" }], (id) => id.toUpperCase());
  expect(s.map((x) => x.seconds)).toEqual([40, 60, 60]);
  expect(s[0]!.label).toBe("A");
  expect(warmupTotalMin(s)).toBe(3);
});
