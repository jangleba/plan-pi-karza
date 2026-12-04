import { normalizeState, onExerciseStateSaved, type CheckIn, type ExerciseState, type Profile, type WeightLog } from "../engine";
import { supabase } from "./supabase";
import {
  checkInToRow, parseProfile, rowToCheckIn, rowsToWeightLog, toRemoteProfile, weightLogToRows,
  type WeightRow,
} from "./sync-map";

import { getScope } from "./store";
import { loadConsent } from "../legal/consent";

/**
 * Identyfikator użytkownika, ale TYLKO gdy bieżąca przestrzeń danych należy do tego samego konta.
 * Dzięki temu dane jednego konta (lub gościa) nie mogą zostać wysłane na inne konto, np. po zmianie sesji.
 */
export async function uid(): Promise<string | null> {
  if (!supabase) return null;
  const scope = getScope();
  if (scope.kind !== "user") return null;
  const { data } = await supabase.auth.getUser();
  const id = data.user?.id ?? null;
  return id !== null && id === scope.id ? id : null;
}

/** Dane zdrowotne/samopoczucia (check-in, masa, MAS) idą do chmury tylko po jawnej, odwoływalnej zgodzie na tę synchronizację. */
const healthSyncOn = (): boolean => loadConsent("health_sync").granted;

/** Zapisy do chmury są „po cichu": błąd sieci nie psuje pracy offline. */
async function safe(fn: () => PromiseLike<unknown>): Promise<void> {
  try {
    await fn();
  } catch {
    /* brak sieci – dane zostają lokalnie */
  }
}

export async function pushProfile(p: Profile): Promise<void> {
  const user_id = await uid();
  if (!supabase || !user_id) return;
  const data = toRemoteProfile(p, new Date().toISOString().slice(0, 10)); // jawny kontrakt pól; null = osoba poniżej progu wieku
  if (!data) return;
  await safe(() => supabase!.from("profiles").upsert({ user_id, data, updated_at: new Date().toISOString() }));
}

export async function pushMas(distance_m: number): Promise<void> {
  const user_id = await uid();
  if (!supabase || !user_id || !healthSyncOn()) return;
  await safe(() => supabase!.from("mas_tests").insert({ user_id, distance_m }));
}

export async function pushWeightLog(log: WeightLog): Promise<void> {
  const user_id = await uid();
  if (!supabase || !user_id || !healthSyncOn()) return;
  const rows = weightLogToRows(log).map((r) => ({ ...r, user_id }));
  if (rows.length) await safe(() => supabase!.from("weight_log").upsert(rows));
}

export async function pushCheckIn(day: string, c: CheckIn): Promise<void> {
  const user_id = await uid();
  if (!supabase || !user_id || !healthSyncOn()) return;
  await safe(() => supabase!.from("check_ins").upsert({ user_id, ...checkInToRow(day, c) }));
}

/** Stan silnika ćwiczeń (sprzęt, umiejętności, preferencje, historia): jeden dokument, tylko za zgodą na synchronizację danych zdrowotnych. */
export async function pushExerciseState(s: ExerciseState): Promise<void> {
  const user_id = await uid();
  if (!supabase || !user_id || !healthSyncOn()) return;
  await safe(() => supabase!.from("exercise_state").upsert({ user_id, data: s, updated_at: new Date().toISOString() }));
}
let pushTimer: ReturnType<typeof setTimeout> | undefined;
/** Zapisy lokalne są łączone w jedno wysłanie (2 s ciszy), więc szybkie wpisy nie obciążają sieci. */
onExerciseStateSaved((s) => { clearTimeout(pushTimer); pushTimer = setTimeout(() => { void pushExerciseState(s); }, 2000); });

export interface Remote {
  profile: Profile | null;
  /** Czy odpowiedź o profilu jest wiarygodna (brak błędu serwera/sieci). Gdy false, nie wiemy, czy konto ma profil. */
  profileOk: boolean;
  masDistance: number | null;
  weightLog: WeightLog;
  checkIn: CheckIn | null;
  exerciseState: ExerciseState | null;
}

/** Pobiera dane użytkownika; null przy braku sesji lub sieci. */
export async function pullAll(today: string): Promise<Remote | null> {
  const user_id = await uid();
  if (!supabase || !user_id) return null;
  try {
    const health = healthSyncOn(); // bez zgody na synchronizację danych zdrowotnych nie pobieramy ich z chmury
    const [p, m, w, c, x] = await Promise.all([
      supabase.from("profiles").select("data").eq("user_id", user_id).maybeSingle(),
      health ? supabase.from("mas_tests").select("distance_m").eq("user_id", user_id).order("tested_on", { ascending: false }).order("id", { ascending: false }).limit(1) : Promise.resolve({ data: [], error: null }),
      health ? supabase.from("weight_log").select("exercise_id,kg,reps,logged_on,next_kg").eq("user_id", user_id) : Promise.resolve({ data: [], error: null }),
      health ? supabase.from("check_ins").select("recovery,feeling,less").eq("user_id", user_id).eq("day", today).maybeSingle() : Promise.resolve({ data: null, error: null }),
      health ? supabase.from("exercise_state").select("data").eq("user_id", user_id).maybeSingle() : Promise.resolve({ data: null, error: null }),
    ]);
    // profil i dane zdrowotne są niezależne: błąd w jednej tabeli (np. check_ins) nie może odebrać profilu,
    // bo wtedy po zalogowaniu pojawiałby się onboarding od nowa
    const profileOk = !p.error;
    const healthOk = !m.error && !w.error && !c.error && !x.error;
    return {
      profile: profileOk ? parseProfile(p.data?.data) : null,
      profileOk,
      masDistance: healthOk ? ((m.data as Array<{ distance_m: number }> | null)?.[0]?.distance_m ?? null) : null,
      weightLog: healthOk ? rowsToWeightLog((w.data ?? []) as WeightRow[]) : {},
      checkIn: healthOk && c.data ? rowToCheckIn(c.data as never) : null,
      exerciseState: healthOk && x.data ? normalizeState((x.data as { data: unknown }).data) : null,
    };
  } catch {
    return null;
  }
}
