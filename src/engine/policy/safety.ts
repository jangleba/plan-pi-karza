import type { ReasonCode } from "./rules";

export type Readiness = "blocked" | "reduced" | "normal" | "unknown";
export type Exposure = "strength_lower" | "strength_upper" | "eccentric_lower" | "acceleration" | "max_velocity" | "plyometric" | "deceleration" | "hiit" | "rsa" | "technical" | "recovery";
export const ALL_EXPOSURES: Exposure[] = ["strength_lower", "strength_upper", "eccentric_lower", "acceleration", "max_velocity", "plyometric", "deceleration", "hiit", "rsa", "technical", "recovery"];
export type Symptom = "none" | "pain" | "severe";

export interface Decision { status: Readiness; reasonCodes: ReasonCode[]; allowed: Exposure[]; requiresReview: boolean; messagePl?: string }

/** Bramka bezpieczeństwa przed generowaniem i rozpoczęciem sesji. Nie diagnozuje i nie wydaje zgody na powrót do sportu; brak danych nie oznacza „jesteś bezpieczny”. */
export function evaluateSafety(i: { symptom?: Symptom | null; checkedIn: boolean }): Decision {
  if (i.symptom === "severe") return { status: "blocked", reasonCodes: ["SAFETY_STOP"], allowed: [], requiresReview: true, messagePl: "Omdlenie, ból w klatce, duszność niewspółmierna do wysiłku, gorączka lub objawy neurologiczne: przerwij aktywność i skontaktuj się z lekarzem. W nagłej sytuacji zadzwoń pod 112." };
  if (i.symptom === "pain") return { status: "blocked", reasonCodes: ["SAFETY_STOP"], allowed: [], requiresReview: true, messagePl: "Nowy, ostry lub narastający ból albo uraz: dziś nie trenuj. Jeśli ból nie mija, skonsultuj się z lekarzem lub fizjoterapeutą. Aplikacja nie ocenia urazów ani nie wydaje zgody na powrót do sportu." };
  if (!i.checkedIn) return { status: "unknown", reasonCodes: ["CHECKIN_MISSING"], allowed: [...ALL_EXPOSURES], requiresReview: false };
  return { status: "normal", reasonCodes: [], allowed: [...ALL_EXPOSURES], requiresReview: false };
}
