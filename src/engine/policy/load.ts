/** Obciążenie wewnętrzne: sRPE = czas × RPE (0–10). Brak wartości to null, nigdy 0; planowane i wykonane oddzielnie. Bez wskaźników stosunku obciążeń i bez „bezpiecznych zakresów”. */
export interface LoggedEvent { id: string; source: "club" | "match" | "individual"; date: string; durationMin?: number | null; sessionRPE?: number | null; status?: "completed" | "planned" | "skipped" | "cancelled" | "unknown" }

export function sRpeAu(durationMin: number | null | undefined, rpe: number | null | undefined): number | null {
  if (typeof durationMin !== "number" || typeof rpe !== "number" || !Number.isFinite(durationMin) || !Number.isFinite(rpe)) return null;
  if (durationMin <= 0 || rpe < 0 || rpe > 10) return null;
  return Math.round(durationMin * rpe);
}

/** Ten sam event z dwóch źródeł (ten sam id, albo ten sam dzień, rodzaj i czas) liczymy raz. */
export function dedupeEvents(events: LoggedEvent[]): LoggedEvent[] {
  const seen = new Set<string>();
  return events.filter((e) => {
    const k = e.id || `${e.source}|${e.date}|${e.durationMin ?? ""}`;
    const k2 = `${e.source}|${e.date}|${e.durationMin ?? ""}|${e.sessionRPE ?? ""}`;
    if (seen.has(k) || seen.has(k2)) return false;
    seen.add(k); seen.add(k2); return true;
  });
}

export interface LoadSum { au: number; counted: number; missing: number; completeness: number }
/** Suma wykonanych sesji w oknie `days` dni kończącym się w `through`, z informacją o kompletności danych (ile wykonanych bez RPE). */
export function sumLoad(events: LoggedEvent[], through: string, days: number): LoadSum {
  const from = new Date(Date.parse(through) - (days - 1) * 86_400_000).toISOString().slice(0, 10);
  const done = dedupeEvents(events).filter((e) => e.date >= from && e.date <= through && (e.status === "completed" || e.status === undefined));
  let au = 0, counted = 0, missing = 0;
  for (const e of done) { const v = sRpeAu(e.durationMin, e.sessionRPE); if (v === null) missing++; else { au += v; counted++; } }
  return { au, counted, missing, completeness: done.length ? counted / done.length : 1 };
}

/** Skoki: jedno lądowanie obunóż = dwa kontakty kończyn; jednonóż = jeden. Metryk nie sumujemy ze sobą. */
export function plyoMetrics(trials: number, sets: number, takeoff: "two_leg" | "one_leg" | "alternating"): { landingEvents: number; limbContacts: number } {
  const landingEvents = Math.max(0, trials) * Math.max(0, sets);
  return { landingEvents, limbContacts: landingEvents * (takeoff === "two_leg" ? 2 : 1) };
}
