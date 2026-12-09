export interface WarmStep { exerciseId: string; seconds: number; perSide: boolean; label: string }
const gen = (label: string, seconds: number, perSide = false): WarmStep => ({ exerciseId: "", seconds, perSide, label });

/** Rozgrzewka biegowa krok po kroku (≈ 12 min). */
export const RUN_WARMUP: WarmStep[] = [gen("Spokojny trucht", 300), gen("Wymachy nóg w przód i w tył", 40, true), gen("Marsz z unoszeniem kolan", 40), gen("Wykroki z rotacją tułowia", 60), gen("Przyspieszenie 1: 60% prędkości, 20 m", 25), gen("Przyspieszenie 2: 80% prędkości, 20 m", 25), gen("Przyspieszenie 3: 90% prędkości, 20 m", 25)];
/** Schłodzenie po biegu lub sprincie (≈ 9 min). */
export const RUN_COOLDOWN: WarmStep[] = [gen("Trucht lub marsz, tętno w dół", 300), gen("Rozciąganie łydek przy ścianie", 40, true), gen("Rozciąganie przodu uda", 40, true), gen("Rozciąganie tyłu uda", 40, true), gen("Głębokie oddechy, spokojnie", 30)];

/** Kroki rozgrzewki z czasem: 40 s na ćwiczenie, 60 s gdy robisz je na obie strony („/ nogę”, „/ stronę”), plus 5 s na przejście. */
export function warmupSteps(items: Array<{ exerciseId: string; reps: string }>, name: (id: string) => string): WarmStep[] {
  return items.map((i) => {
    const perSide = /nog|stron/.test(i.reps);
    return { exerciseId: i.exerciseId, perSide, seconds: perSide ? 60 : 40, label: name(i.exerciseId) };
  });
}
export const warmupTotalMin = (steps: WarmStep[]): number => Math.max(1, Math.round(steps.reduce((a, s) => a + s.seconds + 5, 0) / 60));
