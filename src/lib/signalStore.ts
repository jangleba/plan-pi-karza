import type { SignalResult } from "../engine/signals";
import { scoped } from "./store";

const KEY = "signalResults";
export function loadSignals(): SignalResult[] {
  try { const v = JSON.parse(scoped.getItem(KEY) ?? "[]"); return Array.isArray(v) ? (v as SignalResult[]) : []; } catch { return []; }
}
export function addSignal(r: SignalResult): void {
  try { scoped.setItem(KEY, JSON.stringify([...loadSignals(), r].slice(-100))); } catch { /* brak pamięci */ }
}
