import { bodyweightTemplate } from "../bodyweight";
import { mesoPhase, templateFor, type Item, type SessionTemplate } from "../library";
import type { Position } from "../profile";
import type { Level, Season, SeasonGoal, SessionVariant } from "../types";

/**
 * Szablony celowe obok pięciu notatek trenera (A–E): hipertrofia (dół/góra), utrzymanie w sezonie i powrót po przerwie.
 * Pozycja szablonu = funkcja slotu; `prefer` to kolejność ćwiczeń (gumy i hantle jako warianty), a silnik wybiera pierwsze dopuszczone.
 * Dawki hipertrofii (7–12 powt., 2–3 serie blisko upadku, ostatnie serie do upadku tylko w ćwiczeniach bezpiecznych) – decyzja produktu, do przeglądu trenera.
 */
const it = (exerciseId: string, sets: number, reps: string, extra: Partial<Item> = {}): Item => ({ exerciseId, sets, reps, ...extra });
const H = (exerciseId: string, sets: number, prefer: string[] = []): Item => it(exerciseId, sets, "7–12", { hyp: true, prefer });

export const HYP_LOWER: SessionTemplate = {
  id: "hyp-lower", name: "Masa mięśniowa – dolne partie", module: "strength", phase: "volume",
  blocks: [
    { title: "Aktywacja", items: [it("knee-iso-push", 2, "5 × 1 s / nogę"), it("research-glute-bridge-march", 2, "8", { prefer: ["glute-bridge"] })] },
    { title: "Przód uda", items: [H("goblet-squat", 3, ["research-heel-elevated-goblet-squat", "research-leg-press", "research-front-foot-elevated-split-squat", "ext-banded-squat", "split-squat", "bw-squat"]), H("research-leg-extension", 2, ["research-lateral-step-up", "step-up"])] },
    { title: "Tył uda", items: [H("research-dumbbell-romanian-deadlift", 3, ["research-kickstand-romanian-deadlift", "ext-banded-romanian-deadlift", "sl-rdl-bw"]), H("research-lying-leg-curl", 3, ["slider-leg-curl", "research-swiss-ball-leg-curl", "ext-banded-leg-curl", "research-seated-leg-curl"])] },
    { title: "Pośladki", items: [H("research-barbell-hip-thrust", 3, ["ext-banded-hip-thrust", "sl-straight-leg-ht", "sl-glute-bridge", "ext-banded-glute-bridge", "glute-bridge"])] },
    { title: "Łydki i przywodziciele", items: [H("research-standing-calf-raise", 3, ["research-seated-calf-raise", "sl-calf-raise", "research-seated-dumbbell-calf-raise"]), H("research-standing-cable-hip-adduction", 2, ["research-supine-adductor-squeeze", "research-side-lying-hip-adduction"]), H("ext-banded-lateral-walk", 2)] },
    { title: "Core", items: [it("side-plank", 2, "30 s / stronę"), it("research-pallof-press", 2, "10 / stronę", { prefer: ["research-pallof-hold"] })] },
  ],
};

export const HYP_UPPER: SessionTemplate = {
  id: "hyp-upper", name: "Masa mięśniowa – góra ciała", module: "strength", phase: "volume",
  blocks: [
    { title: "Aktywacja", items: [it("research-band-pull-apart", 2, "15", { prefer: ["ext-banded-face-pull", "facepull"] })] },
    { title: "Pchanie", items: [H("db-bench-press", 3, ["research-incline-dumbbell-bench-press", "bench-press", "ext-banded-chest-press", "research-dumbbell-floor-press", "push-up"]), H("research-dumbbell-overhead-press", 3, ["research-half-kneeling-landmine-press", "research-standing-single-arm-landmine-press"])] },
    { title: "Ciągnięcie", items: [H("research-chest-supported-dumbbell-row", 3, ["db-row", "research-seated-cable-row", "ext-banded-row", "inverted-row"]), H("research-lat-pulldown", 3, ["research-assisted-pull-up", "research-band-assisted-pull-up", "ext-banded-lat-pulldown", "research-chin-up", "research-pull-up"])] },
    { title: "Barki i ramiona", items: [H("ext-dumbbell-lateral-raise", 2), H("ext-dumbbell-reverse-fly", 2, ["ext-banded-face-pull", "facepull"]), H("ext-dumbbell-biceps-curl", 2, ["ext-banded-biceps-curl"]), H("ext-dumbbell-triceps-extension", 2, ["ext-banded-triceps-pushdown"])] },
    { title: "Core", items: [it("research-front-plank", 3, "30 s"), it("research-dead-bug", 2, "8", { prefer: ["research-bird-dog"] })] },
  ],
};

export const MAINTENANCE: SessionTemplate = {
  id: "strength-maintenance", name: "Siła – utrzymanie w sezonie", module: "strength", phase: "intensity",
  blocks: [
    { title: "Aktywacja", items: [it("knee-iso-push", 2, "5 × 1 s / nogę")] },
    { title: "Siła nóg", items: [it("back-squat", 2, "3", { prefer: ["goblet-squat", "step-up", "bw-squat"] }), it("research-dumbbell-romanian-deadlift", 2, "5", { prefer: ["sl-rdl-bw", "sl-glute-bridge", "glute-bridge"] })] },
    { title: "Góra", items: [it("db-bench-press", 2, "5", { prefer: ["bench-press", "push-up"] }), it("db-row", 2, "5", { prefer: ["bb-row", "inverted-row"] })] },
    { title: "Dodatki", items: [it("research-standing-calf-raise", 2, "10", { prefer: ["sl-calf-raise"] }), it("research-short-lever-copenhagen-hold", 2, "20 s / stronę", { prefer: ["research-supine-adductor-squeeze"] }), it("side-plank", 2, "30 s / stronę")] },
  ],
};

export const RETURN_BREAK: SessionTemplate = {
  id: "strength-return", name: "Siła – powrót po przerwie", module: "strength", phase: "volume",
  blocks: [
    { title: "Aktywacja", items: [it("knee-iso-push", 2, "5 × 1 s / nogę"), it("research-glute-bridge-march", 2, "8", { prefer: ["glute-bridge"] })] },
    { title: "Dolne partie", items: [it("bw-squat", 2, "8", { prefer: ["research-wall-sit"] }), it("glute-bridge", 2, "10", { prefer: ["sl-glute-bridge"] }), it("research-reverse-lunge", 2, "6 / nogę", { prefer: ["split-squat"] })] },
    { title: "Góra", items: [it("incline-push-up", 2, "8", { prefer: ["research-wall-push-up", "push-up"] }), it("ext-banded-row", 2, "10", { prefer: ["inverted-row", "research-chest-supported-dumbbell-row"] })] },
    { title: "Core", items: [it("research-front-plank", 2, "20 s"), it("research-bird-dog", 2, "6 / stronę")] },
  ],
};

/** Blok uzupełniający hipertrofię (drugi cel) dopinany do notatek trenera w fazie objętościowej poza sezonem. */
const HYP_EXTENSION = { title: "Hipertrofia (uzupełnienie)", items: [H("research-lat-pulldown", 2, ["research-assisted-pull-up", "ext-banded-lat-pulldown"]), H("ext-dumbbell-lateral-raise", 2)] };

export interface PickInput {
  weekInCycle: number; position?: Position; hasGym: boolean; level: Level; date: string;
  season?: Season; goal?: SeasonGoal; goal2?: SeasonGoal; sessionVariant?: SessionVariant;
}
const dow = (iso: string) => (new Date(Date.parse(iso)).getUTCDay() + 6) % 7;

/**
 * Wybór szablonu siłowego: cel, moment sezonu, dzień po meczu. Notatki trenera (A–E) zostają bazą dla pozostałych przypadków.
 * Hipertrofia: poza sezonem na przemian dół/góra (wg dnia tygodnia i tygodnia cyklu), w sezonie utrzymanie.
 */
export function pickStrengthTemplate(i: PickInput): { template: SessionTemplate; deload: boolean } {
  const deload = mesoPhase(i.weekInCycle) === "deload";
  const inseason = (i.season ?? "inseason") === "inseason";
  if (i.goal === "return") return { template: RETURN_BREAK, deload };
  if (i.goal === "hypertrophy") {
    if (inseason) return { template: MAINTENANCE, deload };
    const lower = i.sessionVariant !== "upper" && (dow(i.date) + i.weekInCycle) % 2 === 0;
    return { template: lower ? HYP_LOWER : HYP_UPPER, deload };
  }
  const base = i.hasGym ? templateFor("strength", i.weekInCycle, i.position)! : { template: bodyweightTemplate(i.level, mesoPhase(i.weekInCycle)), deload };
  if (i.goal2 === "hypertrophy" && !inseason && base.template.phase === "volume" && !deload)
    return { template: { ...base.template, id: `${base.template.id}+hyp`, blocks: [...base.template.blocks, HYP_EXTENSION] }, deload: base.deload };
  return base;
}
export const GOAL_TEMPLATES = [HYP_LOWER, HYP_UPPER, MAINTENANCE, RETURN_BREAK];

/* ---------- rozgrzewka z mobilności dynamicznej i aktywacja przed meczem ---------- */
const W = (ids: string[]): Item => it(`research-${ids[0]}`, 1, "8", { prefer: ids.slice(1).map((x) => `research-${x}`) });
const WARM_LOWER: Item[] = [
  W(["half-kneeling-hip-flexor-rock", "adductor-rock-back", "90-90-hip-switch"]),
  W(["knee-to-wall-ankle-rock"]),
  W(["squat-to-stand", "lateral-squat-weight-shift"]),
  W(["walking-lunge-with-rotation", "world-s-greatest-stretch-flow", "inchworm"]),
];
const WARM_UPPER: Item[] = [
  W(["side-lying-open-book", "quadruped-thoracic-rotation"]),
  W(["wall-slide", "scapular-push-up"]),
  W(["shoulder-controlled-articular-rotation"]),
  W(["inchworm", "world-s-greatest-stretch-flow"]),
];
const WARM_SPRINT: Item[] = [
  W(["knee-to-wall-ankle-rock"]),
  W(["forward-backward-leg-swing", "side-to-side-leg-swing"]),
  W(["walking-knee-hug", "walking-quadriceps-pull"]),
  W(["walking-lunge-with-rotation", "hip-controlled-articular-rotation"]),
];

/** Rozgrzewka dobrana do dnia: sprint, góra ciała (hipertrofia góry, dzień po meczu), pełna siła = dół + klatka piersiowa/barki. */
export function warmupItems(t: SessionTemplate, variant?: SessionVariant): Item[] {
  if (t.module === "sprint") return WARM_SPRINT;
  if (t.id.startsWith("hyp-upper") || variant === "upper") return WARM_UPPER;
  if (t.id.startsWith("hyp-lower") || t.id.startsWith("strength-return")) return WARM_LOWER;
  return [...WARM_LOWER.slice(0, 3), WARM_UPPER[0]!];
}
const COOL_LOWER: Item[] = [
  W(["half-kneeling-hip-flexor-rock"]),
  W(["adductor-rock-back", "90-90-hip-switch"]),
  W(["knee-to-wall-ankle-rock"]),
];
const COOL_UPPER: Item[] = [W(["side-lying-open-book", "quadruped-thoracic-rotation"]), W(["wall-slide", "scapular-push-up"])];
/** Schłodzenie na końcu sesji: dół ciała (siła nóg, sprint) albo góra (dzień górny). */
export function cooldownItems(t: SessionTemplate, variant?: SessionVariant): Item[] {
  if (t.id.startsWith("hyp-upper") || variant === "upper") return COOL_UPPER;
  return t.module === "sprint" || t.id.startsWith("hyp-lower") ? COOL_LOWER : [...COOL_LOWER, COOL_UPPER[0]!];
}
export function withWarmup(t: SessionTemplate, variant?: SessionVariant): SessionTemplate {
  if (t.blocks[0]?.title === "Warm-up") return t;
  const ramp = t.module === "sprint" ? [{ title: "Rozbieg narastający", items: [it("research-progressive-build-up-run", 3, "20 m", { note: "60% → 80% → 90% prędkości, przerwa na powolny powrót", prefer: ["sprint-30"] })] }] : [];
  const cool = t.id === "match-activation" ? [] : [{ title: "Cool-down", items: cooldownItems(t, variant) }];
  return { ...t, blocks: [{ title: "Warm-up", items: warmupItems(t, variant) }, ...ramp, ...t.blocks, ...cool] };
}

/** Aktywacja przed meczem (MD-1): krótka mobilność + sprężystość + lekkie przyspieszenia. */
export const MATCH_ACTIVATION: SessionTemplate = {
  id: "match-activation", name: "Match Activation", module: "sprint", phase: "sprint",
  blocks: [
    { title: "Warm-up", items: [...WARM_LOWER.slice(0, 2), WARM_UPPER[3]!] },
    { title: "Activation", items: [it("pogo-jumps", 2, "6", { prefer: ["research-bilateral-pogo-jump"] }), it("research-a-skip", 2, "20 m", { prefer: ["research-a-march", "skip-przejscia"] })] },
    { title: "Light speed", items: [it("research-rolling-start-acceleration", 2, "15 m", { prefer: ["research-progressive-build-up-run", "sprint-30"] })] },
  ],
};
