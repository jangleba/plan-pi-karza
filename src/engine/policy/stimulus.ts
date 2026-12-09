import type { Phase } from "../types";
import { ALL_EXPOSURES, evaluateSafety, type Decision, type Exposure, type Symptom } from "./safety";
import type { ReasonCode } from "./rules";

/** Jawna tabela: które ekspozycje są zablokowane w danym oknie. Przy konflikcie okien wygrywa decyzja bardziej restrykcyjna (suma zakazów). */
const HEAVY: Exposure[] = ["max_velocity", "rsa", "hiit", "plyometric", "eccentric_lower", "deceleration", "acceleration"];
const BY_PHASE: Partial<Record<Phase, { forbid: Exposure[]; code: ReasonCode }>> = {
  "MD+1": { forbid: ["max_velocity", "acceleration", "rsa", "hiit", "plyometric", "eccentric_lower", "deceleration", "strength_lower"], code: "MATCH_WINDOW" },
  "MD-2": { forbid: ["rsa", "eccentric_lower", "max_velocity", "hiit"], code: "MATCH_WINDOW" },
  "MD-1": { forbid: [...HEAVY, "strength_lower"], code: "MATCH_WINDOW" },
  MD: { forbid: [...HEAVY, "strength_lower", "strength_upper"], code: "MATCH_WINDOW" },
  congested: { forbid: [...HEAVY, "strength_lower"], code: "MATCH_CONGESTION" },
};
const UNKNOWN_FORBID: Exposure[] = ["max_velocity", "rsa", "hiit", "plyometric", "eccentric_lower", "deceleration"];
const CLUB_FORBID: Exposure[] = ["max_velocity", "rsa", "hiit", "eccentric_lower"];

export interface DayInput { phase: Phase; checkedIn: boolean; isClub: boolean; clubLoad?: "light" | "heavy" | "unknown"; symptom?: Symptom | null }

/** Decyzja dnia: bezpieczeństwo, potem okno meczowe, klub i brak danych. `unknown` i `reduced` nigdy nie odblokowują ciężkiej pracy. */
export function decideDay(d: DayInput): Decision {
  const safety = evaluateSafety({ symptom: d.symptom, checkedIn: d.checkedIn });
  if (safety.status === "blocked") return safety;
  const forbid = new Set<Exposure>();
  const codes: ReasonCode[] = [...safety.reasonCodes];
  const w = BY_PHASE[d.phase];
  if (w) { w.forbid.forEach((e) => forbid.add(e)); codes.push(w.code); }
  if (!d.checkedIn) UNKNOWN_FORBID.forEach((e) => forbid.add(e));
  if (d.isClub && d.clubLoad !== "light") { CLUB_FORBID.forEach((e) => forbid.add(e)); codes.push("CLUB_LOAD_UNKNOWN"); }
  const status = d.checkedIn ? (forbid.size ? "reduced" : "normal") : "unknown";
  return { status, reasonCodes: [...new Set(codes)], allowed: ALL_EXPOSURES.filter((e) => !forbid.has(e)), requiresReview: false };
}
