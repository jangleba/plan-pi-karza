import { clone, sourcesForTags, type ResearchRecord } from "./researchData";
import { INSTRUCTIONS } from "./instructions";
import type { ExerciseVariant, LoadConvention, Role, RxType } from "./types";

/**
 * Publikacja kandydatów badawczych do puli produkcyjnej. Treść (funkcje slotu, typ recepty, instrukcje) jest szkicem do przeglądu trenera:
 * status `reviewed` oznacza „treść przygotowana”, a nie „zatwierdzona przez trenera”. Karta jest tekstowa, bez animacji (nie podstawiamy cudzych).
 */
const UNSAFE_TO_FAIL = ["barbell", "trap_bar", "safety_bar", "rack", "landmine_anchor", "heavy_band"];
const LOADED_TOKENS: Array<[string, LoadConvention]> = [
  ["barbell", "total_kg"], ["trap_bar", "total_kg"], ["safety_bar", "total_kg"], ["kettlebell", "total_kg"],
  ["dumbbells", "per_dumbbell_kg"], ["dumbbell", "per_dumbbell_kg"],
  ["cable_station", "machine_setting"], ["cable_row_station", "machine_setting"], ["lat_pulldown_station", "machine_setting"], ["leg_press_machine", "machine_setting"],
  ["leg_extension_machine", "machine_setting"], ["seated_leg_curl_machine", "machine_setting"], ["lying_leg_curl_machine", "machine_setting"], ["seated_calf_machine", "machine_setting"],
  ["belt_squat_station", "machine_setting"], ["assisted_pull_up_machine", "machine_setting"],
];

const rules: Array<[RegExp, string[]]> = [
  [/long-lever-bridge-hold/, ["hip_ext", "iso_hip"]],
  [/hip-hinge-isometric/, ["iso_hip"]],
  [/(hip-thrust|glute-bridge)/, ["hip_ext"]],
  [/mid-thigh/, ["iso_hip"]],
  [/(squat-isometric|wall-sit|spanish|split-squat-isometric|lateral-lunge-isometric)/, ["iso_knee"]],
  [/dowel-hip-hinge|(romanian|deadlift|back-extension|pull-through)/, ["hip_hinge"]],
  [/(jump|hop|bound|snap-down|triple|pogo|skipping|tuck|slam)/, []],
  [/(squat|lunge|step-up|step-down|leg-press)/, ["squat_main"]],
  [/leg-extension/, ["knee_ext"]],
  [/(leg-curl|hamstring-bridge|nordic)/, ["knee_flex"]],
  [/calf-raise/, ["calf"]],
  [/(tibialis|eversion|inversion|toe-walk)/, ["ankle_stability"]],
  [/(copenhagen|adductor|hip-adduction)/, ["adductor"]],
  [/(overhead-press|landmine-press|landmine-push)/, ["push_vertical"]],
  [/(push-up|bench-press|floor-press)/, ["push_main"]],
  [/(pull-up|chin-up|pulldown)/, ["pull_vertical"]],
  [/(scapular|face-pull|pull-apart|prone-y)/, ["scapular"]],
  [/row/, ["pull_row"]],
  [/(plank|hollow)/, ["core_iso"]],
  [/pallof/, ["core_antirot"]],
  [/cable-(chop|lift)/, ["core_rot"]],
  [/carry/, ["carry"]],
  [/(dead-bug|bird-dog|crunch|rollout|bear-crawl)/, ["core_trunk"]],
  [/hip-flexion/, ["hip_flexion"]],
];

const MOBILITY_FN: Record<string, string> = { ankle: "mobility_ankle", hip: "mobility_hip", walking_preparation: "mobility_walk", whole_body: "mobility_whole", thoracic: "mobility_thoracic", shoulder: "mobility_shoulder" };
const FAMILY_FN: Record<string, string[]> = {
  landing: ["plyo_landing"], ankle_dominant_plyometric: ["plyo_ankle"], skipping: ["plyo_horizontal"], horizontal_plyometric: ["plyo_horizontal"],
  repeated_jump: ["plyo_repeated"], vertical_jump: ["jump_prep"], medicine_ball_throw: ["upper_power"], push_press: ["upper_power"], upper_body_plyometric: ["upper_power"],
  ballistic_hip_extension: ["power_block"], loaded_jump: ["power_block"], weightlifting_derivative: ["power_block"],
  drill: ["sprint_prep"], acceleration: ["acceleration"], upright_running: ["max_speed"], curved_running: ["curve"],
  deceleration: ["decel"], direction_transition: ["cod"], planned_cod: ["cod"], reactive: ["reactive"],
  continuous_running: ["conditioning", "conditioning_aerobic"], mixed_running_walking: ["conditioning", "conditioning_aerobic"], non_running_continuous: ["conditioning", "conditioning_aerobic"],
  aerobic_intervals: ["conditioning", "conditioning_intervals"], submaximal_running_intervals: ["conditioning", "conditioning_intervals"], non_running_intervals: ["conditioning", "conditioning_intervals"], repeated_sprint: ["conditioning", "conditioning_rsa"],
};
const LOWER = new Set(["mobility_ankle", "mobility_hip", "mobility_walk", "squat_main", "hip_hinge", "hip_ext", "knee_flex", "knee_ext", "calf", "ankle_stability", "adductor", "abductor", "hip_flexion", "iso_knee", "iso_hip", "power_block", "jump_prep", "jump_after_strength", "plyo_landing", "plyo_ankle", "plyo_horizontal", "plyo_repeated", "sprint_prep", "acceleration", "acceleration_skill", "max_speed", "speed_exposure", "curve", "decel", "cod", "reactive", "conditioning"]);

export function fnsFor(r: ResearchRecord): string[] {
  const id = r.id.replace(/^research-/, "");
  let fns: string[] = [];
  if (r.module === "gym") { for (const [re, f] of rules) if (re.test(id)) { fns = f; break; } }
  else if (r.module === "dynamic_mobility") fns = [MOBILITY_FN[r.family] ?? "mobility_whole"];
  else {
    fns = FAMILY_FN[r.family] ?? [];
    if (id.includes("pogo")) fns = [...fns, "jump_prep", "jump_after_strength"];
    if (id === "box-jump") fns = ["jump_prep", "jump_after_strength"];
    if (id.includes("sled-march")) fns = ["acceleration_skill"];
    if (r.family === "resisted_acceleration" && !id.includes("march")) fns = ["acceleration"];
    if (id.includes("build-up")) fns = ["speed_exposure"];
    if (r.module === "ballistic" && /(jump-squat|trap-bar|high-pull)/.test(id)) fns = ["power_block"];
  }
  if (!fns.length && r.module === "gym") fns = [r.family];
  return fns;
}

function rxFor(r: ResearchRecord): RxType {
  if (r.module === "sprint") return "sprint";
  if (r.module === "deceleration_cod") return "cod";
  if (r.module === "conditioning") return "conditioning";
  if (r.module === "plyometric") return "plyometric";
  if (r.module === "dynamic_mobility") return "strength";
  if (r.module === "ballistic") return /(medicine-ball|plyometric-push-up)/.test(r.id) ? "plyometric" : "strength";
  return r.programmingUnit === "seconds" && /isometric/.test(r.contractionTypeHint) ? "isometric" : "strength";
}

const roleFor = (r: ResearchRecord): Role[] => (r.module === "gym" ? ["main_stimulus", "accessory"] : (r.roleHints as Role[]));

export function publishResearch(rows: ResearchRecord[], exclude: Set<string>): ExerciseVariant[] {
  const out: ExerciseVariant[] = [];
  for (const r of rows) {
    if (exclude.has(r.id)) continue;
    const cues = INSTRUCTIONS[r.id.replace(/^research-/, "")];
    const tokens = new Set(r.setupOptions.flatMap((o) => o.equipmentAllOf));
    const conv = LOADED_TOKENS.find(([t]) => tokens.has(t))?.[1] ?? (tokens.has("band") || tokens.has("light_band") || tokens.has("heavy_band") ? "machine_setting" : "bodyweight");
    const bandOnly = conv === "machine_setting" && !LOADED_TOKENS.some(([t, c]) => c === "machine_setting" && tokens.has(t));
    const rx = rxFor(r);
    const fns = fnsFor(r);
    const id = r.id.replace(/^research-/, "");
    const contraction = r.contractionTypeHint as ExerciseVariant["contraction"];
    const unilateral = /(single-leg|split|lunge|step-|kickstand|rear-foot|one-arm|single-arm|suitcase|bounds)/.test(id) || (r.module === "dynamic_mobility" && /(half-kneeling|swing|open-book|quadruped|adductor-rock|knee-hug|quadriceps|articular|world|straight-leg|ankle-rock|hip-switch)/.test(id));
    const advanced = r.skillDemand === "advanced";
    out.push({
      id: r.id, version: 1, canonicalId: r.variantOf ?? r.id, nameEn: r.nameEn, namePl: r.namePl, family: r.family,
      movementPatterns: [r.module === "gym" ? r.family : r.module], jointActions: [], primaryGoal: r.primaryAdaptation, secondaryGoals: [],
      functions: fns, roles: roleFor(r), contraction, laterality: unilateral ? "unilateral" : /(alternating|skip|run|sprint)/.test(id) ? "alternating" : "bilateral",
      minimumAge: r.minimumAge, setupOptions: clone(r.setupOptions), prerequisites: [...r.prerequisites], supervision: r.supervision,
      familiarityRequired: false, allowedPrescriptionTypes: [rx],
      contentStatus: cues ? "complete" : "incomplete", reviewStatus: cues ? "reviewed" : "research_candidate",
      instructionsPl: cues ? [...cues] : [],
      evidence: sourcesForTags(r.sourceTags).map((sourceId) => ({ sourceId, scope: "family_inference" as const, limitations: ["Kontekst rodziny; nie walidacja wariantu."] })),
      cns: advanced || (r.module === "gym" && ["barbell", "trap_bar", "safety_bar"].some((t) => tokens.has(t))) ? 3 : r.skillDemand === "foundation" ? 1 : 2,
      loaded: conv !== "bodyweight" && !bandOnly, loadConvention: conv,
      failureSafe: rx === "strength" && contraction === "dynamic" && r.module === "gym" && !advanced && ![...tokens].some((t) => UNSAFE_TO_FAIL.includes(t)),
      lowerBody: fns.some((f) => LOWER.has(f)), unit: r.programmingUnit as ExerciseVariant["unit"],
    });
  }
  return out.filter((v) => v.contentStatus === "complete");
}
