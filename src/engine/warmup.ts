export interface WarmStep { exerciseId: string; seconds: number; perSide: boolean; label: string }

/** Kroki rozgrzewki z czasem: 40 s na ćwiczenie, 60 s gdy robisz je na obie strony („/ nogę”, „/ stronę”), plus 5 s na przejście. */
export function warmupSteps(items: Array<{ exerciseId: string; reps: string }>, name: (id: string) => string): WarmStep[] {
  return items.map((i) => {
    const perSide = /nog|stron/.test(i.reps);
    return { exerciseId: i.exerciseId, perSide, seconds: perSide ? 60 : 40, label: name(i.exerciseId) };
  });
}
export const warmupTotalMin = (steps: WarmStep[]): number => Math.max(1, Math.round(steps.reduce((a, s) => a + s.seconds + 5, 0) / 60));
