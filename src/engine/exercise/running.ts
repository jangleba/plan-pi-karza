import { strainOf, type CheckIn } from "../adapt";
import type { MesoPhase } from "../library";
import type { Mas } from "../mas";
import type { Position } from "../profile";
import { masBlock, masTestSession, positionRepDelta, runSession, type RunBlock, type RunSession } from "../run";
import type { Level } from "../types";
import { fnv } from "./generate";
import { qualify } from "./qualify";
import { VARIANTS } from "./variants";
import type { AthleteContext } from "./types";

/**
 * Format sesji biegowej wybierany z puli wydolnościowej wg fazy cyklu, check-inu, sezonu i sprzętu (decyzje produktu, do przeglądu trenera):
 *  objętość: interwały MAS lub extensive tempo; intensywność: 15/15 (MAS) lub powtarzane sprinty (tylko poza sezonem, nigdy MD-2/MD-3);
 *  rozładowanie i ciężki dzień: bieg łatwy lub run-walk; rower/wioślarz zastępują bieg po „dziś bez biegu” lub przy przeciążeniu.
 * Interwały MAS wymagają aktualnego MAS; dawkowanie (`known_*`) podaje aplikacja.
 */
const LISTS = {
  volume: ["research-mas-based-running-intervals", "research-extensive-tempo-run-intervals"],
  intensity: ["research-mas-based-running-intervals", "research-repeated-straight-line-sprints"],
  easy: ["research-continuous-easy-run", "research-run-walk-intervals"],
  nonRun: ["research-continuous-stationary-bike-ride", "research-stationary-bike-intervals", "research-rowing-ergometer-intervals"],
} as const;

/** Odmiana interwałów wybierana przez zawodnika: 30/30 przy MAS albo małe gry z piłką. */
export type RunAlt = "standard" | "30_30" | "ball";

export interface RunChoice { variantId: string; reasonPl: string }

export function chooseRunFormat(ctx: AthleteContext, phase: MesoPhase, o: { strain: "none" | "light" | "heavy"; noRunToday?: boolean }): RunChoice {
  const cycle = Math.floor((Math.max(1, ctx.weekInCycle) - 1) / 5);
  const hasNonRun = ["stationary_bike", "rowing_ergometer"].some((t) => ctx.declared.equipment.includes(t));
  const overloaded = o.strain === "heavy" || ctx.weekLoad === "veryHigh";
  const rsaOk = ctx.season !== "inseason" && ctx.mdPhase !== "MD-2" && ctx.mdPhase !== "MD-3";
  let key: keyof typeof LISTS = phase === "deload" || o.strain === "heavy" ? "easy" : phase;
  if (hasNonRun && (o.noRunToday || overloaded)) key = "nonRun";
  const pick = (list: readonly string[], why: string): RunChoice | null => {
    const ok = list.map((id) => VARIANTS[id]).filter((v): v is NonNullable<typeof v> => !!v && qualify(v, ctx).ok && !(v.functions.includes("conditioning_rsa") && !rsaOk));
    if (!ok.length) return null;
    const v = [...ok].sort((a, b) => fnv(`${ctx.seed}|run|${cycle}|${a.id}`) - fnv(`${ctx.seed}|run|${cycle}|${b.id}`) || a.id.localeCompare(b.id))[0]!;
    return { variantId: v.id, reasonPl: why };
  };
  const why: Record<keyof typeof LISTS, string> = { volume: "Faza objętościowa: praca tlenowa.", intensity: "Faza intensywna: krótsze, szybsze odcinki.", easy: "Rozładowanie lub lżejszy dzień: spokojny bieg.", nonRun: "Dziś bez biegu: rower lub wioślarz." };
  return pick(LISTS[key], why[key]) ?? pick(LISTS.easy, why.easy) ?? { variantId: "research-continuous-easy-run", reasonPl: why.easy };
}

const LV = { beginner: 0, intermediate: 1, advanced: 2 } as const;
const plain = (label: string, reps: number, workS: number, restS: number, text: string, sets = 1, setRestS = 180): RunBlock =>
  ({ label, reps, sets, workS, restS, setRestS, percentMas: 0, paceText: text, distanceM: 0 });

/** Sesja biegowa z nowego formatu; bez MAS zostaje test MAS (jak dotąd). */
export function runPlan(ctx: AthleteContext, a: { mas: Mas | null; phase: MesoPhase; level: Level; checkIn: CheckIn; position?: Position; noRunToday?: boolean; alt?: RunAlt }): RunSession {
  if (!a.mas && !a.noRunToday) return masTestSession();
  const strain = strainOf(a.checkIn);
  const c = chooseRunFormat({ ...ctx, masKnown: !!a.mas }, a.phase, { strain, noRunToday: a.noRunToday });
  const l = LV[a.level];
  const base = a.mas ? runSession(a.mas, a.phase, a.level, a.checkIn, a.position) : null;
  const v = VARIANTS[c.variantId]!;
  const f = (n: number) => (strain === "light" ? Math.max(2, Math.ceil(n * 0.75)) : n);
  let s: RunSession;
  switch (c.variantId) {
    case "research-mas-based-running-intervals": s = base ?? masTestSession(); break;
    case "research-extensive-tempo-run-intervals": s = { title: "Extensive Tempo Intervals", warmup: "10 min truchtu, 3 krótkie przyspieszenia", blocks: [a.mas ? masBlock(a.mas, "40 s pracy / 40 s marszu lub truchtu", 80, 40, 40, f([6, 8, 10][l]! + positionRepDelta(a.position)), 2) : plain("40 s pracy / 40 s przerwy", f(8), 40, 40, "umiarkowanie, równo", 2)], notes: ["Tempo równe, bez finiszu na ostatnim odcinku."], isTest: false }; break;
    case "research-repeated-straight-line-sprints": s = { title: "Repeated Sprints", warmup: "10 min truchtu, 3 krótkie przyspieszenia, 2 sprinty 70%", blocks: [plain("6 s sprintu / 24 s przerwy", f([5, 6, 7][l]!), 6, 24, "maksymalnie", 2, 180)], notes: ["Kończ serię, gdy jakość sprintu wyraźnie spada.", "Wolna droga na wybieg."], isTest: false }; break;
    case "research-continuous-easy-run": s = base && (a.phase === "deload" || strain === "heavy") ? base : { title: "Easy Continuous Run", warmup: "5 min marszu", blocks: [plain("Bieg ciągły", 1, [20, 25, 30][l]! * 60, 0, "tempo rozmowy")], notes: [], isTest: false }; break;
    case "research-run-walk-intervals": s = { title: "Run-Walk Intervals", warmup: "5 min marszu", blocks: [plain("2 min biegu / 1 min marszu", [6, 7, 8][l]!, 120, 60, "tempo rozmowy")], notes: ["Bieg spokojny, marsz aktywny."], isTest: false }; break;
    case "research-continuous-stationary-bike-ride": s = { title: "Easy Bike Ride", warmup: "5 min lekkiej jazdy", blocks: [plain("Jazda ciągła", 1, [25, 30, 35][l]! * 60, 0, "tempo rozmowy")], notes: ["Dobierz siodełko. Bez GPS."], isTest: false, noGps: true }; break;
    case "research-stationary-bike-intervals": s = { title: "Bike Intervals", warmup: "5 min lekkiej jazdy", blocks: [plain("3 min mocno / 2 min lekko", f([4, 5, 6][l]!), 180, 120, "mocno, ale równo")], notes: ["Dobierz siodełko. Bez GPS."], isTest: false, noGps: true }; break;
    default: s = { title: "Rowing Intervals", warmup: "5 min lekkiego wiosłowania", blocks: [plain("3 min mocno / 2 min lekko", f([4, 5, 6][l]!), 180, 120, "mocno, ale równo")], notes: ["Technika: nogi, tułów, ręce. Bez GPS."], isTest: false, noGps: true };
  }
  const eligibleAlt = a.alt && a.alt !== "standard" && !s.noGps && !s.isTest && a.phase !== "deload" && strain !== "heavy" && (c.variantId === "research-mas-based-running-intervals" || c.variantId === "research-extensive-tempo-run-intervals");
  if (eligibleAlt && a.alt === "30_30" && a.mas) {
    s = { ...s, title: "Interwały 30/30", blocks: [masBlock(a.mas, "30 s pracy / 30 s trucht", 100, 30, 30, f([10, 12, 14][l]! + positionRepDelta(a.position)), 2)], notes: ["Pierwsze odcinki spokojniej, równe tempo do końca serii."] };
  } else if (eligibleAlt && a.alt === "ball") {
    s = { ...s, title: "Małe gry z piłką", blocks: [plain("Gra 4 na 4 lub 3 na 3 na małym boisku", f([3, 4, 4][l]!), 240, 180, "intensywnie, tempo wyznacza gra")], notes: ["Praca na ok. 85–90% tętna maksymalnego. Boisko ok. 30 × 20 m, dużo piłek na zapas."] };
  }
  return { ...s, variantId: v.id, notes: [...s.notes, c.reasonPl] };
}
