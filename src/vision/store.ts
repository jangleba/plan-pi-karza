import type { VisionResult } from "../engine/vision";
import { scoped } from "../lib/store";

const KEY = "iqVision";

export function loadVision(): VisionResult[] {
  try { const v = JSON.parse(scoped.getItem(KEY) ?? "[]"); return Array.isArray(v) ? (v as VisionResult[]) : []; } catch { return []; }
}
/** Dopisuje wynik (maks. 200 ostatnich; tylko data, rodzaj ćwiczenia i wynik). */
export function addVision(r: VisionResult): void {
  try { scoped.setItem(KEY, JSON.stringify([...loadVision(), r].slice(-200))); } catch { /* brak pamięci */ }
}
