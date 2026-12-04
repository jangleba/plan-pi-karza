import type { QuizRound } from "../engine/sim";
import { scoped } from "../lib/store";

const KEY = "iqQuiz";

export function loadQuiz(): QuizRound[] {
  try { const v = JSON.parse(scoped.getItem(KEY) ?? "[]"); return Array.isArray(v) ? (v as QuizRound[]) : []; } catch { return []; }
}
/** Dopisuje odpowiedzi z rundy quizu (maks. 300 ostatnich; tylko data, rodzaj sytuacji i ocena). */
export function addQuizRounds(rs: QuizRound[]): void {
  try { scoped.setItem(KEY, JSON.stringify([...loadQuiz(), ...rs].slice(-300))); } catch { /* brak pamięci */ }
}
