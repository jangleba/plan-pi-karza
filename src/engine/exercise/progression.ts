import { suggestNext, stepFor, type Choice, type Completion, type Suggestion } from "../progress";
import type { Strain } from "../adapt";
import type { ExerciseState } from "./history";
import { adjustForSets } from "./setlog";
import { VARIANTS } from "./variants";
import { rnum } from "../policy/rules";

export type Axis = "load" | "reps" | "hold_time" | "contacts" | "distance" | "entry_speed" | "none";
export interface ProgressionSuggestion { axis: Axis; textPl: string; options: Choice[]; kg?: Suggestion }

const OPTIONS_STAY: Choice[] = ["stay", "lower", "swap", "skip"];

/**
 * Sugestia kolejnej dawki dla JEDNEGO wariantu, na jednej osi naraz (konserwatywna polityka automatyczna).
 * Zwiększenie pada tylko po potwierdzonym wykonaniu wszystkich powtórzeń, bez obciążenia z check-inu i poza rozładowaniem –
 * i nigdy nie jest nakazem: zawsze można zostać, obniżyć, zmienić ćwiczenie albo pominąć.
 * Potwierdzenie planowanych powtórzeń nie dowodzi dojścia do granicy możliwości, więc nie liczymy z tego maksimum.
 */
export function suggestProgression(state: ExerciseState, variantId: string, ctx: { strain: Strain; deload: boolean }): ProgressionSuggestion {
  const v = VARIANTS[variantId];
  const last = [...state.events].reverse().find((e) => e.exerciseId === variantId && e.variantVersion === (v?.version ?? 1));
  if (!v || !last) return { axis: "none", textPl: "Brak zapisu wykonania tego wariantu – zaczynamy od planu.", options: OPTIONS_STAY };
  const completion: Completion | undefined = last.completion;
  const rx = v.allowedPrescriptionTypes[0];
  const axis: Axis = rx === "strength" ? (v.loaded ? "load" : "reps") : rx === "isometric" ? "hold_time" : rx === "plyometric" ? "contacts" : rx === "sprint" ? "distance" : rx === "cod" ? "entry_speed" : "none";
  if (axis === "load") {
    if (last.loadConvention === "unknown" || !last.performed?.kg)
      return { axis, textPl: "Nie wiemy, jak zapisano ciężar (łącznie, na hantel, dodatkowo do masy ciała). Ustal to, zanim zaproponujemy zmianę – ciężar zostaje.", options: OPTIONS_STAY };
    // V2 (P): zwiększenie dopiero po dwóch porównywalnych wykonaniach (ten sam ciężar, potwierdzone wszystkie powtórzenia); brak danych: ciężar zostaje
    const same = [...state.events].reverse().filter((e) => e.exerciseId === variantId && e.variantVersion === (v?.version ?? 1)).slice(0, rnum("strength.progression", "comparableSessions"));
    const comparable = same.length >= rnum("strength.progression", "comparableSessions") && same.every((e) => e.completion === "all" && e.performed?.kg === last.performed?.kg);
    if (!comparable && completion === "all" && !ctx.deload && ctx.strain === "none")
      return { axis, textPl: "Ciężar zostaje: potrzebne jeszcze jedno porównywalne wykonanie z potwierdzonymi powtórzeniami.", options: OPTIONS_STAY };
    const raw = suggestNext(variantId, last.performed.kg, ctx.strain, ctx.deload, completion);
    const kg = raw && last.performed.setLog ? adjustForSets(raw, last.performed.setLog, { plannedReps: last.planned && last.planned.type === "strength" ? last.planned.reps : 1, lastSetToFailure: last.planned?.type === "strength" && last.planned.lastSetToFailure, topReps: last.planned?.type === "strength" ? last.planned.repsRange?.[1] : undefined }) : raw;
    return { axis, textPl: kg?.text ?? "Ciężar bez zmian.", options: kg?.options ?? OPTIONS_STAY, ...(kg ? { kg } : {}) };
  }
  if (completion !== "all") return { axis, textPl: "Nie potwierdzono pełnego wykonania – dawka bez zmian.", options: OPTIONS_STAY };
  if (ctx.strain !== "none" || ctx.deload) return { axis, textPl: "Dziś lżej lub tydzień rozładowania – dawka bez zmian.", options: OPTIONS_STAY };
  const what: Record<Axis, string> = { load: "", reps: "o jedno powtórzenie więcej", hold_time: "o kilka sekund dłużej", contacts: "o kilka kontaktów więcej", distance: "o kilka metrów dłuższy odcinek", entry_speed: "nieco większą prędkość wejścia", none: "" };
  return { axis, textPl: `Możesz spróbować ${what[axis]} (ostrożna propozycja – zmieniamy tylko jedną rzecz naraz).`, options: ["raise", ...OPTIONS_STAY] };
}
export { stepFor };
