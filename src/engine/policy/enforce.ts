import type { Decision, Exposure } from "./safety";
import { allItems } from "../exercise/generate";
import { VARIANTS } from "../exercise/variants";
import type { GeneratedSession, PlannedItem } from "../exercise/types";

/** Ekspozycje, które niesie ćwiczenie. Mobilność, rozgrzewka i schłodzenie nie są ekspozycją „ciężką”. */
export function tagsOf(i: PlannedItem): Exposure[] {
  const v = VARIANTS[i.variantId];
  if (!v) return [];
  const tags = new Set<Exposure>();
  const fn = v.functions;
  const light = i.slot.role === "preparation" || fn.some((f) => f.startsWith("mobility_"));
  if (light) return [];
  switch (i.rx.type) {
    case "sprint": if (fn.includes("max_speed")) tags.add("max_velocity"); else if (fn.includes("sprint_prep")) break; else tags.add("acceleration"); break;
    case "plyometric": tags.add("plyometric"); break;
    case "cod": tags.add("deceleration"); break;
    case "conditioning": tags.add(fn.includes("conditioning_rsa") ? "rsa" : i.rx.intervals > 1 ? "hiit" : "recovery"); break;
    case "strength": {
      const lower = v.movementPatterns.some((p) => ["squat", "hinge", "calf", "hipflexor"].includes(p));
      const upper = v.movementPatterns.some((p) => ["push", "pull"].includes(p));
      if (v.family === "knee_flexion" && v.contraction === "eccentric_emphasis") tags.add("eccentric_lower");
      if (lower) tags.add("strength_lower");
      if (upper) tags.add("strength_upper");
      break;
    }
    default: break;
  }
  return [...tags];
}

export interface PolicyViolation { itemId: string; variantId: string; exposure: Exposure }
/** Ćwiczenia sprzeczne z decyzją dnia (plan wygenerowany, ręcznie zmieniony lub zaimportowany). */
export function violations(session: GeneratedSession, d: Decision): PolicyViolation[] {
  const allowed = new Set(d.allowed);
  const out: PolicyViolation[] = [];
  for (const i of allItems(session)) for (const e of tagsOf(i)) if (!allowed.has(e)) out.push({ itemId: i.itemId, variantId: i.variantId, exposure: e });
  return out;
}

/** Usuwa z planu ćwiczenia zabronione w danym dniu i zapisuje je jako pominięte z powodem (kod `policy`). Aktywacja meczowa jest wyłączona z kontroli. */
export function enforceDecision(session: GeneratedSession, d: Decision): GeneratedSession {
  if (d.status !== "blocked" && (session.templateId === "match-activation" || (d.status === "normal" && d.allowed.length === 11))) return session;
  const bad = d.status === "blocked" ? new Set(allItems(session).map((i) => i.itemId)) : new Set(violations(session, d).map((v) => v.itemId));
  if (!bad.size) return session;
  const dropped: PlannedItem[] = [];
  const blocks = session.blocks.map((b) => ({ ...b, items: b.items.filter((i) => (bad.has(i.itemId) ? (dropped.push(i), false) : true)) }));
  const omitted = [...session.omitted, ...dropped.map((i) => ({ itemId: i.itemId, slot: i.slot, plannedVariantId: i.variantId, code: "policy", messagePl: "Pominięte dziś: zbyt duże obciążenie w tym oknie tygodnia." }))];
  return { ...session, blocks, omitted };
}
