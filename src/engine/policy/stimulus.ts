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

/** Powód przerwy (cel „powrót po przerwie"): zwykła przerwa, uraz albo choroba. */
export type ReturnReason = "rest" | "injury" | "illness";
export interface DayInput { phase: Phase; checkedIn: boolean; isClub: boolean; clubLoad?: "light" | "heavy" | "unknown"; symptom?: Symptom | null; returnReason?: ReturnReason; returnCleared?: boolean }

/** Przerwa po urazie/chorobie bez potwierdzenia: żadnego automatycznego powrotu do intensywnej pracy. */
const RETURN_FORBID: Exposure[] = ["acceleration", "max_velocity", "plyometric", "deceleration", "hiit", "rsa", "eccentric_lower"];

/** Decyzja dnia: bezpieczeństwo, potem okno meczowe, klub i brak danych. `unknown` i `reduced` nigdy nie odblokowują ciężkiej pracy. */
export function decideDay(d: DayInput): Decision {
  const safety = evaluateSafety({ symptom: d.symptom, checkedIn: d.checkedIn });
  if (safety.status === "blocked") return safety;
  const forbid = new Set<Exposure>();
  const codes: ReasonCode[] = [...safety.reasonCodes];
  const w = BY_PHASE[d.phase];
  if (w) { w.forbid.forEach((e) => forbid.add(e)); codes.push(w.code); }
  if (d.returnReason && d.returnReason !== "rest" && !d.returnCleared) {
    RETURN_FORBID.forEach((e) => forbid.add(e)); codes.push("RETURN_UNCLEARED");
  }
  if (!d.checkedIn) UNKNOWN_FORBID.forEach((e) => forbid.add(e));
  if (d.isClub && d.clubLoad !== "light") { CLUB_FORBID.forEach((e) => forbid.add(e)); codes.push("CLUB_LOAD_UNKNOWN"); }
  const status = d.checkedIn ? (forbid.size ? "reduced" : "normal") : "unknown";
  return { status, reasonCodes: [...new Set(codes)], allowed: ALL_EXPOSURES.filter((e) => !forbid.has(e)), requiresReview: forbid.size > 0 && codes.includes("RETURN_UNCLEARED") };
}

/**
 * Opcjonalne dołożenie pracy (top-up) po meczu bez minut. Tylko gdy minuty są ZNANE i równe 0 (brak danych ≠ 0),
 * decyzja dnia jest „normal" i nie ma żadnego okna ograniczającego. Nigdy obowiązkowe.
 */
export function topUpOffer(minutes: number | null | undefined, decision: Decision): { offered: boolean; mandatory: false } {
  const ok = minutes === 0 && decision.status === "normal" && decision.reasonCodes.length === 0;
  return { offered: ok, mandatory: false };
}
