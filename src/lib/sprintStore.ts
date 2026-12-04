import { scoped } from "./store";
import type { SprintAnalysis } from "../engine";

/** Podsumowania analiz sprintu z nagrania (tylko na urządzeniu; wideo i szkielet nie są zapisywane). */
export interface SprintRecord {
  date: string;
  fps: number;
  method: "video_estimate";
  splits: Array<{ m: number; t: number }>;
  vMax: number | null;
  gctMs: number | null;
  flightMs: number | null;
  stepLengthM: number | null;
  stepsPerS: number | null;
  coverage: number;
}
const KEY = "sprintAnalyses";

export function loadSprintRecords(): SprintRecord[] {
  try { const v = JSON.parse(scoped.getItem(KEY) ?? "[]"); return Array.isArray(v) ? (v as SprintRecord[]) : []; } catch { return []; }
}
export function saveSprintRecord(a: SprintAnalysis, date: string): SprintRecord {
  const rec: SprintRecord = {
    date, fps: a.quality.fps, method: "video_estimate", splits: a.splits, vMax: a.vMax ? Math.round(a.vMax.speed * 100) / 100 : null,
    gctMs: a.summary.gctMs !== null ? Math.round(a.summary.gctMs) : null, flightMs: a.summary.flightMs !== null ? Math.round(a.summary.flightMs) : null,
    stepLengthM: a.summary.stepLengthM !== null ? Math.round(a.summary.stepLengthM * 100) / 100 : null,
    stepsPerS: a.summary.stepsPerS !== null ? Math.round(a.summary.stepsPerS * 100) / 100 : null, coverage: Math.round(a.quality.coverage * 100) / 100,
  };
  try { scoped.setItem(KEY, JSON.stringify([...loadSprintRecords(), rec].slice(-60))); } catch { /* brak pamięci */ }
  return rec;
}
