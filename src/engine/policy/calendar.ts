/** Okna meczowe z kalendarza. Aplikacja zna daty, nie godziny, więc odstępy są szacowane (24 h na dzień) i oznaczone jako `date_only`. */
export interface MatchEvent { date: string; status?: "scheduled" | "completed" | "skipped" | "cancelled" | "unknown"; matchMinutes?: number | null }
export interface MatchWindows { hoursSinceLastMatch: number | null; hoursUntilNextMatch: number | null; congested: boolean; minutesKnown: boolean; precision: "date_only" }

const DAY = 86_400_000;
const live = (e: MatchEvent) => e.status !== "cancelled" && e.status !== "skipped";

export function deriveMatchWindows(events: MatchEvent[], today: string, congestedGapHours = 96): MatchWindows {
  const seen = new Set<string>();
  const ms = events.filter(live).filter((e) => (seen.has(e.date) ? false : (seen.add(e.date), true))).map((e) => e.date).sort(); // ten sam mecz nie liczy się dwa razy
  const t = Date.parse(today);
  const prev = [...ms].reverse().find((d) => d < today), next = ms.find((d) => d > today);
  const hSince = prev ? Math.round((t - Date.parse(prev)) / DAY) * 24 : null;
  const hUntil = next ? Math.round((Date.parse(next) - t) / DAY) * 24 : null;
  const congested = prev && next ? Math.round((Date.parse(next) - Date.parse(prev)) / DAY) * 24 <= congestedGapHours : false;
  const today_ = events.find((e) => e.date === today && live(e));
  return { hoursSinceLastMatch: hSince, hoursUntilNextMatch: hUntil, congested, minutesKnown: !!today_ && typeof today_.matchMinutes === "number", precision: "date_only" };
}
