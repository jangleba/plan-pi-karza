import { firstNumber } from "../progress";
import { rnum } from "../policy/rules";
import type { Item } from "../library";
import type { ExerciseVariant, RxPhase, Role, Rx } from "./types";

/** Tekst recepty pokazywany zawodnikowi (z pól; `text` ma pierwszeństwo – to pierwotny zapis trenera). */
export function formatRx(rx: Rx): string {
  if (rx.text) return rx.text;
  const side = rx.perSide ? ` / ${rx.sideWord ?? "nogę"}` : "";
  switch (rx.type) {
    case "strength": return `${rx.repsRange ? `${rx.repsRange[0]}–${rx.repsRange[1]}` : rx.reps}${side}`;
    case "isometric": return `${rx.trials} × ${rx.holdS} s${side}`;
    case "plyometric": return rx.category === "throw" ? `${rx.trials} rzutów` : `${rx.trials}${side}`;
    case "sprint": return `${rx.workM} m`;
    case "cod": return `${rx.trials} / stronę`;
    case "conditioning": return rx.intervals === 1 ? `${Math.round(rx.workS / 60)} min` : `${rx.intervals} × ${rx.workS} s (przerwa ${rx.restWorkS} s)`;
  }
}

/** Czas pracy z odpoczynkiem (min) – do walidacji czasu sesji. */
export function rxSeconds(rx: Rx): number {
  const rest = rx.restS ?? 60;
  const work = rx.type === "strength" ? rx.reps * 4 : rx.type === "isometric" ? rx.trials * rx.holdS : rx.type === "sprint" ? rx.reps * 8 : rx.type === "conditioning" ? rx.workS * rx.intervals : 20;
  return rx.sets * (work + rest);
}

/** Recepta z wpisu szablonu trenera (zachowuje dosłowny zapis). */
export function rxFromItem(item: Item, v: ExerciseVariant): Rx {
  const base = { sets: item.sets, text: item.reps };
  const perSide = /nog|stron/.test(item.reps);
  switch (v.allowedPrescriptionTypes[0]) {
    case "isometric": return { ...base, type: "isometric", mode: "yielding", position: "pozycja robocza", holdS: 1, trials: firstNumber(item.reps), effort: "max", perSide, restS: 60 };
    case "plyometric": return { ...base, type: "plyometric", trials: firstNumber(item.reps), takeoff: v.laterality === "unilateral" ? "one_leg" : "two_leg", landing: "stick", direction: "vertical", category: "vertical", perSide, restS: 90 };
    case "sprint": return { ...base, type: "sprint", reps: 1, runInM: 0, workM: firstNumber(item.reps), runOutM: 10, intensityBasis: "perceived", restS: 90 };
    case "cod": return { ...base, type: "cod", trials: firstNumber(item.reps), sides: "both", entry: "submax", stopZoneM: 3, restS: 90 };
    case "conditioning": return { ...base, type: "conditioning", workS: 60, restWorkS: 60, intervals: item.sets, intensityBasis: "perceived" };
    default: {
      const m = item.note?.match(/\d-\d-(\d|x)/i);
      return { ...base, type: "strength", reps: firstNumber(item.reps), perSide, load: { convention: v.loadConvention, ...(item.pctRM ? { pctRM: item.pctRM } : {}) }, ...(m ? { tempo: m[0] } : {}), restS: item.pctRM ? 180 : 120 };
    }
  }
}

/**
 * Nowa recepta dla INNEGO wariantu (po zamianie, dodaniu, zmianie, uzupełnieniu): z polityki, nie z poprzedniego zadania.
 * Dawki to wersjonowana polityka produktu (POLICY_VERSION), do przeglądu trenera – nie wynik badań.
 * Wiek wpływa na dawkę (zapas powtórzeń, brak pracy do upadku poniżej 18 lat), nie na dostęp.
 */
export const POLICY_VERSION = 3;
const UPPER_FAMILIES = new Set(["push", "pull", "shoulder", "arms", "core", "scapular", "rotation"]);
const ISOLATION_FAMILIES = new Set(["arms", "shoulder", "calf"]);
export interface RxOpts { young?: boolean; hyp?: boolean; sets?: number; /** Początkujący: większy zapas powtórzeń. */ beginner?: boolean }

export function prescribe(v: ExerciseVariant, role: Role, phase: RxPhase, o: RxOpts = {}): Rx {
  const heavy = phase === "intensity";
  const light = phase === "deload";
  const sets = (n: number) => o.sets ?? (light ? Math.max(2, n - 1) : n);
  const perSide = v.laterality === "unilateral";
  const fn = v.functions;
  const has = (...f: string[]) => f.some((x) => fn.includes(x));
  switch (v.allowedPrescriptionTypes[0]) {
    case "isometric": {
      const over = v.contraction === "overcoming_isometric";
      const holdS = over ? 5 : v.family === "core" ? 30 : v.family === "adduction" ? 20 : 30;
      return { type: "isometric", mode: over ? "overcoming" : "yielding", position: "pozycja robocza", holdS, trials: over ? 3 : 1, effort: over ? "max" : "submax", sets: sets(3), perSide, restS: 60 };
    }
    case "plyometric": {
      const category = has("plyo_landing") ? "landing" : has("upper_power") ? "throw" : has("plyo_horizontal") ? "horizontal" : has("plyo_ankle", "plyo_repeated") ? "ankle" : "vertical";
      const trials = category === "throw" ? 5 : category === "ankle" ? 10 : category === "landing" ? 4 : heavy ? 3 : 5;
      return { type: "plyometric", trials, takeoff: v.laterality === "unilateral" ? "one_leg" : v.laterality === "alternating" ? "alternating" : "two_leg", landing: category === "ankle" ? "rebound" : "stick", direction: has("plyo_horizontal") ? "horizontal" : "vertical", category, sets: sets(3), perSide, restS: category === "throw" ? 60 : 90 };
    }
    case "sprint": {
      const workM = has("sprint_prep") ? 20 : has("acceleration_skill") ? 10 : has("acceleration") ? 15 : has("max_speed") ? 20 : has("curve") ? 25 : has("speed_exposure") ? 40 : 20;
      return { type: "sprint", reps: 1, runInM: has("max_speed") ? 20 : 0, workM, runOutM: 10, intensityBasis: "perceived", sets: sets(has("sprint_prep") ? 2 : 3), restS: has("sprint_prep") ? 45 : 120 };
    }
    case "cod": return { type: "cod", trials: has("decel") ? 3 : 2, sides: "both", entry: "submax", stopZoneM: 3, sets: sets(3), restS: 90 };
    case "conditioning": {
      const aerobic = has("conditioning_aerobic");
      const rsa = has("conditioning_rsa");
      return { type: "conditioning", workS: aerobic ? 1200 : rsa ? 6 : 30, restWorkS: aerobic ? 0 : rsa ? 24 : 30, intervals: aerobic ? 1 : rsa ? 6 : 8, intensityBasis: "perceived", sets: rsa ? 2 : 1 };
    }
    default: {
      if (has("mobility_ankle", "mobility_hip", "mobility_walk", "mobility_whole", "mobility_thoracic", "mobility_shoulder")) {
        const r = v.functions.includes("mobility_shoulder") || v.functions.includes("mobility_thoracic") ? 6 : 8;
        return { type: "strength", reps: r, sets: 1, perSide, load: { convention: "bodyweight" }, restS: 0 };
      }
      const metres = v.unit === "metres";
      if (metres) return { type: "strength", reps: 1, sets: sets(3), perSide, load: { convention: v.loadConvention }, restS: 60, text: "20 m" };
      if (o.hyp) {
        // nigdy do upadku (0 RIR): hipertrofia 1–2 RIR tylko u doświadczonych dorosłych, inni 3–4
        return { type: "strength", reps: 10, repsRange: [7, 12], sets: sets(3), perSide, load: { convention: v.loadConvention }, restS: 90, rir: o.young || o.beginner ? rnum("strength.rir", "beginnerOrYouth") : rnum("strength.rir", "hypertrophyExperienced") };
      }
      const main = role === "main_stimulus";
      const sideWord = UPPER_FAMILIES.has(v.family) ? "stronę" as const : "nogę" as const;
      if (has("power_block", "upper_power")) return { type: "strength", reps: 3, sets: sets(main ? 4 : 3), perSide, sideWord, load: { convention: v.loadConvention }, restS: main ? 150 : 90 };
      // zakres zależy od roli: główne złożone 3–5 (intensywność) lub 5–8 (objętość), pomocnicze złożone 6–8 / 8–12, izolacje 12–15
      const isolation = !main && (ISOLATION_FAMILIES.has(v.family) || has("delts", "biceps", "triceps", "forearms"));
      const range: [number, number] = isolation ? [12, 15] : main ? (heavy ? [3, 5] : [5, 8]) : heavy ? [6, 8] : [8, 12];
      const reps = o.young && main && heavy ? Math.max(range[0], 5) : Math.round((range[0] + range[1]) / 2 - (main && heavy ? 0.5 : 0));
      const rir = o.young || o.beginner ? rnum("strength.rir", "beginnerOrYouth") : rnum("strength.rir", "adult");
      return { type: "strength", reps, repsRange: o.young && main && heavy ? [5, 5] : range, sets: sets(main ? (heavy ? 4 : 4) : isolation ? 3 : 3), perSide, sideWord, load: { convention: v.loadConvention }, restS: main ? 150 : isolation ? 60 : 90, rir };
    }
  }
}

/** Krótka uwaga do dawki (zapas powtórzeń, praca do upadku) pokazywana przy ćwiczeniu. */
export function rxNote(rx: Rx): string | undefined {
  if (rx.type !== "strength" || !rx.repsRange) return undefined;
  return rx.lastSetToFailure ? "blisko upadku; ostatnia seria do upadku" : `${rx.rir ?? 1}–${(rx.rir ?? 1) + 1} powt. w zapasie`;
}

/**
 * Objętość i dystans sprintu dostosowane do zawodnika i dnia: początkujący mają mniej powtórzeń, poniżej 18 lat sprint do 30 m i maks. 4 serie,
 * a w MD-3 maksymalny sprint tylko do 20 m. Dawki to polityka produktu, do przeglądu trenera.
 */
export function tuneSprint(rx: Rx, o: { level: string; age: number; mdPhase?: string; fn?: string }): Rx {
  if (rx.type !== "sprint") return rx;
  let { sets, workM } = rx;
  let restS = rx.restS;
  // prędkość lotna: dłuższa przerwa niż po przyspieszeniach (3–6 min wg specyfikacji; wartości w rejestrze, do przeglądu trenera)
  if (sprintZone(o.fn) === "fly") restS = Math.max(restS ?? 0, rnum("sprint.volume", "flyRestS"));
  if (o.level === "beginner") sets = Math.max(2, Math.round(sets * 0.7));
  if (o.age < 18) { sets = Math.min(sets, 4); workM = Math.min(workM, 30); }
  if (o.mdPhase === "MD-3") workM = Math.min(workM, 20);
  if (sets === rx.sets && workM === rx.workM && restS === rx.restS) return rx;
  return { ...rx, sets, workM, restS, ...(workM !== rx.workM || rx.text ? { text: `${workM} m` } : {}) };
}

export type SprintZone = "accel" | "fly" | "curve";
/** Strefa sprintu wg funkcji slotu: start/przyspieszenie, prędkość lotna (bieg pionowy, ekspozycja na prędkość) lub łuk. */
export function sprintZone(fn?: string): SprintZone {
  return fn === "max_speed" || fn === "speed_exposure" ? "fly" : fn === "curve" ? "curve" : "accel";
}
/** Metry sprintu w sesji, osobno dla stref (liczy tylko ćwiczenia z receptą sprintu, bez rozgrzewkowych drilli). */
export function sprintMetrics(items: Array<{ slot: { fn: string }; rx: Rx }>): { accelM: number; flyM: number; curveM: number; runInM: number } {
  const m = { accelM: 0, flyM: 0, curveM: 0, runInM: 0 };
  for (const i of items) {
    if (i.rx.type !== "sprint" || i.slot.fn === "sprint_prep" || i.slot.fn === "acceleration_skill") continue;
    const meters = i.rx.sets * i.rx.reps * i.rx.workM;
    const z = sprintZone(i.slot.fn);
    if (z === "fly") m.flyM += meters; else if (z === "curve") m.curveM += meters; else m.accelM += meters;
    m.runInM += i.rx.sets * i.rx.reps * i.rx.runInM;
  }
  return m;
}
