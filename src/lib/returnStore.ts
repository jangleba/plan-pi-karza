import { scoped } from "./store";
import type { ReturnReason } from "../engine/policy";

const KEY = "returnBreak";
export interface ReturnBreak { reason: ReturnReason; /** Potwierdzenie lekarza/fizjoterapeuty zaznaczone przez użytkownika (nie jest weryfikowane przez aplikację). */ cleared: boolean }

export function loadReturnBreak(): ReturnBreak | null {
  try {
    const v = JSON.parse(scoped.getItem(KEY) ?? "null") as Partial<ReturnBreak> | null;
    if (!v || (v.reason !== "rest" && v.reason !== "injury" && v.reason !== "illness")) return null;
    return { reason: v.reason, cleared: v.cleared === true };
  } catch { return null; }
}
export function saveReturnBreak(b: ReturnBreak): void { try { scoped.setItem(KEY, JSON.stringify(b)); } catch { /* brak pamięci */ } }
