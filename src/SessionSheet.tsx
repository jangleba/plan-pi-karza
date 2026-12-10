import { useMemo, useState } from "react";
import { DrillPreview } from "./drill/DrillPreview";
import { TechniqueSession } from "./TechniqueSession";
import { DrillFull } from "./drill/DrillFull";
import { HalfPitchView } from "./HalfPitch";
import { InviteComposer } from "./InviteSheets";
import { Sheet } from "./Sheet";
import { pushWeightLog } from "./lib/sync";
import { loadExtras } from "./lib/extras";
import { MasCard, loadMas, saveMasDistance } from "./MasCard";
import { RunTracker } from "./RunTracker";
import { SessionBlocks } from "./SessionBlocks";
import { ExerciseSheet } from "./exercises/ExerciseSheet";
import { DrawTool } from "./tools/Draw";
import { StimuliTool } from "./tools/Stimuli";
import { Group, ListRow } from "./ui";
import { CueTrainer } from "./CueTrainer";
import { SignalTrainer } from "./SignalTrainer";
import { WarmupTimer } from "./WarmupTimer";
import { REASON_CODES, decideDay } from "./engine/policy";
import { sprintMetrics } from "./engine/exercise/rx";
import { loadReturnBreak } from "./lib/returnStore";
import { enforceDecision } from "./engine/policy/enforce";
import { RUN_COOLDOWN, RUN_WARMUP, warmupTotalMin } from "./engine/warmup";
import type { RunAlt } from "./engine/exercise/running";
import { GearPicker } from "./GearPicker";
import { CameraCapture, type Recording } from "./CameraCapture";
import { SprintMeasure } from "./SprintAnalyzer";
import { ExerciseChangeSheet, type ChangeMode } from "./ExerciseChangeSheet";
import { EXERCISES, VARIANTS, RECOVERY, RECOVERY_LIGHT, applyChoice, bodyweightTemplate, drillsFor, DRILL_GROUPS, adaptPlanned, addEvents, adjustForSets, cleanSets, estimate1RMFromSets, runPlan, withWarmup, MATCH_ACTIVATION, allItems as allPlanItems, isLoaded, displayName, sessionName, SESSION_KIND_EN, pickStrengthTemplate, weekLevel, weekLoadTotal, weekStartOf, loadHistory, applyUnlocks, selfConfirmable, applyExerciseChange, buildContext, consumeSkips, declare, ensureMigrated, formatRx, generateSession, loadExerciseState, loadPlanOps, previewExerciseChange, recordExerciseOutcome, replayOps, saveExerciseState, savePlanOps, setCompetences, splitTokens, toBlocks, restSuggested, estimate1RM, firstNumber, loadLog, saveLog, strainOf, suggestNext, masTestSession, mesoPhase, runSession, templateFor } from "./engine";
import type { Equipment, Operation, StoredOp, Unlock, ExerciseState } from "./engine";
import type { Season, SeasonGoal, PerformedSet } from "./engine";
import type { CheckIn, Drill, DrillGroup, Choice, Completion, DayPlan, HistoryEvent, Level, Mas, Position, Suggestion } from "./engine";

/** Spokojne ruchy na dzień regeneracji (opcjonalne, kolejność stała). */
const RECOVERY_MOBILITY = ["research-90-90-hip-switch", "research-side-lying-open-book", "research-adductor-rock-back", "research-quadruped-thoracic-rotation"];

interface ConfirmRow { exerciseId: string; kg: number; planned: string; plannedReps: number; sets: number }

const KIND_TITLE: Record<string, string> = {
  strength: "Siła", run: "Bieganie", sprint: "Sprint",
  technique: "Technika z piłką", activation: "Aktywacja", recovery: "Regeneracja",
};

export function SessionSheet({
  day, checkIn, checkedIn, weekInCycle, level, position, hasGym, equipment, season, goal, goal2, inviterName, age, onSkipDay, onClose,
}: { equipment?: Equipment[]; season?: Season; goal?: SeasonGoal; goal2?: SeasonGoal; day: DayPlan; checkIn: CheckIn; checkedIn: boolean; weekInCycle: number; level: Level; position?: Position; hasGym: boolean; inviterName?: string; age?: number; onSkipDay?: () => void; onClose: () => void }) {
  const [mas, setMas] = useState<Mas | null>(loadMas);
  const [warmSignals, setWarmSignals] = useState(false);
  const [runAlt, setRunAlt] = useState<RunAlt>("standard");
  const [runTimer, setRunTimer] = useState<"warm" | "cool" | null>(null);
  const [startSignals, setStartSignals] = useState(false);
  const [running, setRunning] = useState(false);
  const [log, setLog] = useState(loadLog);
  const [weights, setWeights] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<Suggestion[] | null>(null);
  // krok pośredni: zawodnik sam potwierdza, jak poszło (samo „koniec sesji” i wpisane kg nie są potwierdzeniem wykonania)
  const [confirm, setConfirm] = useState<ConfirmRow[] | null>(null);
  const [report, setReport] = useState<Record<string, Completion>>({});
  // opcjonalny zapis serii (powt., kg, RIR) – szybki zapis ciężaru działa bez niego
  const [setLogs, setSetLogs] = useState<Record<string, PerformedSet[]>>({});
  // bardzo słaby dzień: proponujemy regenerację zamiast sesji indywidualnej (mecze i klub zostają bez zmian); decyduje zawodnik
  const [restChoice, setRestChoice] = useState<"ask" | "rest" | "train">("ask");
  const planned = day.session;
  const suggestRest = !!planned && planned.kind !== "recovery" && restSuggested(checkIn);
  const swapped = suggestRest && restChoice === "rest";
  const s = swapped ? { ...planned!, kind: "recovery" as const } : planned;
  const rec = swapped ? RECOVERY_LIGHT : RECOVERY;
  /** Zapis sesji: regeneracja z check-inu liczy się do zaplanowanego rodzaju (regularność), z oznaczeniem. */
  const sessionEvent = (): HistoryEvent[] => (s ? [swapped ? { date: day.date, type: "session", key: planned!.kind, value: 1, viaRest: true } : { date: day.date, type: "session", key: s.kind, value: 1 }] : []);
  const [info, setInfo] = useState<{ id: string; note?: string } | null>(null);
  const [tool, setTool] = useState<"stim" | "draw" | null>(null);
  const [halfDrill, setHalfDrill] = useState<Drill | null>(null);
  const [fullDrill, setFullDrill] = useState<Drill | null>(null);
  const [inviteDrill, setInviteDrill] = useState<Drill | null>(null);
  const [group, setGroup] = useState<DrillGroup | null>(null);
  const myDrills = drillsFor(position);
  const myGroup = group && myDrills.some((d) => d.group === group) ? group : (DRILL_GROUPS.find(([g]) => myDrills.some((d) => d.group === g))?.[0] ?? "dribble");
  const both = !!s && day.isClub;
  const [view, setView] = useState<"own" | "club">(s ? "own" : "club");
  const module = s?.kind === "strength" || s?.kind === "sprint" || s?.kind === "activation" ? s.kind : null;
  const found = module
    ? module === "activation" || (module === "sprint" && day.phase === "MD-1")
      ? { template: withWarmup(MATCH_ACTIVATION), deload: false } // dzień przed meczem: tylko aktywacja, bez sprintu na maksa
    : module === "strength"
      ? (() => { const p = pickStrengthTemplate({ weekInCycle, position, hasGym, level, date: day.date, season, goal, goal2, sessionVariant: s?.variant }); return { ...p, template: withWarmup(p.template, s?.variant) }; })()
      : (() => {
          const t0 = templateFor(module, weekInCycle, position);
          const t = t0 && { ...t0, template: withWarmup(t0.template) };
          // lekki sprint (dzień przed meczem, przerwa w sezonie) = mniej serii
          return t && s?.variant === "light" ? { ...t, deload: true } : t;
        })()
    : null;
  // silnik ćwiczeń: wspólna kwalifikacja (wiek, sprzęt, opanowanie, nadzór) dla generowania, adaptacji i ręcznych zmian
  const [exState, setExState] = useState<ExerciseState>(() => ensureMigrated(loadExerciseState(), loadLog()));
  const updateEx = (n: ExerciseState) => { setExState(n); saveExerciseState(n); };
  const ctx = useMemo(
    () => buildContext(exState, { age: age ?? 16, level, position, equipment: equipment ?? (hasGym ? ["gym", "bodyweight"] : ["bodyweight"]), weekInCycle, season, goal, goal2, mdPhase: day.phase, sessionVariant: s?.variant, weekLoad: weekLevel(weekLoadTotal(loadExtras(), loadHistory(), weekStartOf(day.date), day.date)) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [exState, age, level, position, equipment, hasGym, weekInCycle, season, goal, goal2, day.phase, day.date, s?.variant],
  );
  const [noRun, setNoRun] = useState(false);
  const hasNonRun = ["stationary_bike", "rowing_ergometer"].some((t) => exState.declared.equipment.includes(t));
  const run = s?.kind === "run"
    ? runPlan(ctx, { mas, phase: s?.variant === "light" ? "deload" : mesoPhase(weekInCycle), level, checkIn, position, noRunToday: noRun, alt: runAlt })
    : null;
  const planKey = found ? `${found.template.id}|${weekInCycle}|${found.deload}|${hasGym}` : "";
  const [ops, setOps] = useState<StoredOp[]>(() => (module ? loadPlanOps(day.date, module, planKey) : []));
  const [changeMode, setChangeMode] = useState<ChangeMode | null>(null);
  const [gearOpen, setGearOpen] = useState(false);
  const [sprintCam, setSprintCam] = useState(false);
  const [sprintRec, setSprintRec] = useState<Recording | null>(null);
  const [sprintGallery, setSprintGallery] = useState(false);
  const [sprintSaved, setSprintSaved] = useState(false);
  const checkKey = JSON.stringify(checkIn);
  /** Decyzja dnia: bezpieczeństwo, okno meczowe, klub i brak check-inu. Działa także dla planu ręcznie zmienionego (stosowana po odtworzeniu zmian). */
  const rb = useMemo(loadReturnBreak, []);
  const decision = useMemo(() => decideDay({ phase: day.phase, checkedIn, isClub: day.isClub, symptom: checkIn.symptom, returnReason: rb?.reason, returnCleared: rb?.cleared }), [day.phase, checkedIn, day.isClub, checkIn.symptom, rb]);
  const plan = useMemo(() => {
    if (!found) return null;
    const base = generateSession(ctx, found.template, { date: day.date, deload: found.deload });
    const adaptedPlan = adaptPlanned(base, checkIn, found.deload, ctx, found.template.phase === "intensity" ? "intensity" : "volume");
    return enforceDecision(replayOps(adaptedPlan, ops, ctx).session, decision);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx, planKey, day.date, checkKey, ops, decision]);
  const adapted = found && plan ? { name: sessionName(found.template.id, found.template.name).en, sub: sessionName(found.template.id, found.template.name).pl, blocks: toBlocks(plan), notes: plan.notes } : null;

  /** Zastosowanie zmiany: ten sam walidator co w podglądzie; operacje zapisujemy, więc plan odtwarza się po zmianie danych. */
  const applyOp = (op: Operation, ack: boolean, remember: boolean): string | null => {
    if (!plan || !module) return "Brak sesji.";
    const r = applyExerciseChange(previewExerciseChange(plan, op, ctx), plan, ctx, { ack, remember });
    if (!r.ok) return r.messagePl;
    const next = [...ops, { op, ack }];
    setOps(next);
    savePlanOps(day.date, module, planKey, next);
    if (r.prefsDelta.length) {
      const prefs = { ...exState.prefs };
      for (const d of r.prefsDelta) prefs[d.variantId] = { mode: d.mode, since: day.date };
      updateEx({ ...exState, prefs });
    }
    return null;
  };
  const unlock = (input: Unlock | Unlock[]) => updateEx(applyUnlocks(exState, Array.isArray(input) ? input : [input], day.date));

  /** Ćwiczenia z wpisanym ciężarem: to, co zawodnik ZGŁOSIŁ (plan sesji jest osobno). */
  const reported = (): ConfirmRow[] => {
    const rows: ConfirmRow[] = [];
    adapted?.blocks.forEach((b) => b.items.forEach((i) => {
      const kg = Number((weights[i.id ?? ""] ?? "").replace(",", ".")); // klucz = stabilny identyfikator pozycji
      if (!(kg > 0) || !isLoaded(i.exerciseId)) return;
      rows.push({ exerciseId: i.exerciseId, kg, planned: `${i.sets} × ${i.reps}`, plannedReps: firstNumber(i.reps), sets: i.sets });
    }));
    return rows;
  };

  const finish = () => {
    if (!adapted || !found) { addEvents(sessionEvent()); onClose(); return; }
    const rows = reported();
    if (rows.length === 0) { save(rows); return; }
    setConfirm(rows);
  };

  /** Zapis sesji. Wartość 1RM i propozycje zwiększenia powstają wyłącznie z POTWIERDZONEGO wykonania (`report`). */
  const save = (rows: ConfirmRow[]) => {
    const events: HistoryEvent[] = sessionEvent();
    if (!adapted || !found) { addEvents(events); onClose(); return; }
    const strain = strainOf(checkIn);
    const next = { ...log };
    const out: Suggestion[] = [];
    let ex = exState;
    for (const r of rows) {
      const completion = report[r.exerciseId];
      next[r.exerciseId] = { kg: r.kg, reps: r.plannedReps, date: day.date, ...(completion ? { completion } : {}) };
      if (completion === "all") events.push({ date: day.date, type: "strength", key: r.exerciseId, value: Math.round(estimate1RM(r.kg, r.plannedReps) * 10) / 10 });
      const sets = cleanSets(setLogs[r.exerciseId]);
      const rxPlanned = plan?.blocks.flatMap((b) => b.items).find((i) => i.variantId === r.exerciseId)?.rx;
      const sug0 = suggestNext(r.exerciseId, r.kg, strain, found.deload, completion);
      const sug = sug0 && sets.length ? adjustForSets(sug0, sets, { plannedReps: r.plannedReps, lastSetToFailure: rxPlanned?.type === "strength" && rxPlanned.lastSetToFailure, topReps: rxPlanned?.type === "strength" ? rxPlanned.repsRange?.[1] : undefined }) : sug0;
      if (sug) out.push(sug);
      const rmSets = estimate1RMFromSets(sets);
      if (completion === "all" && rmSets) events.push({ date: day.date, type: "strength", key: `${r.exerciseId}:rir`, value: Math.round(rmSets * 10) / 10 });
      // historia wykonania osobno od planu: wariant, wersja, konwencja kg i zgłoszone wykonanie (bez zmyślania powtórzeń)
      const pv = VARIANTS[r.exerciseId];
      const planned = plan?.blocks.flatMap((b) => b.items).find((i) => i.variantId === r.exerciseId)?.rx ?? null;
      ex = recordExerciseOutcome(ex, { sessionId: plan?.id ?? day.date, exerciseId: r.exerciseId, variantVersion: pv?.version ?? 1, date: day.date, planned, performed: { kg: r.kg, ...(sets.length ? { sets: sets.length, setLog: sets } : {}) }, loadConvention: pv?.loadConvention ?? "unknown", ...(completion ? { completion } : {}), source: "plan" });
    }
    // pominięcie „na następny raz” wykonało się w tej sesji – zużywamy je
    ex = consumeSkips(ex, (plan?.omitted ?? []).filter((o) => o.code === "skip_next").map((o) => o.plannedVariantId));
    updateEx(ex);
    addEvents(events);
    setLog(next);
    saveLog(next);
    void pushWeightLog(next);
    setConfirm(null);
    if (out.length) setSummary(out); else onClose();
  };

  const decide = (sug: Suggestion, choice: Choice) => {
    const next = { ...log };
    const cur = next[sug.exerciseId];
    if (cur) {
      next[sug.exerciseId] = applyChoice(cur, sug, choice);
      // wybór zmienia kolejny dobór: swap → unikaj tego ćwiczenia, skip → pomiń przy następnym generowaniu
      const pv = VARIANTS[sug.exerciseId];
      updateEx(recordExerciseOutcome(exState, { sessionId: plan?.id ?? day.date, exerciseId: sug.exerciseId, variantVersion: pv?.version ?? 1, date: day.date, planned: null, performed: { kg: cur.kg }, loadConvention: pv?.loadConvention ?? "unknown", ...(cur.completion ? { completion: cur.completion } : {}), choice, source: "plan" }));
    }
    setLog(next);
    saveLog(next);
    void pushWeightLog(next);
    setSummary((summary ?? []).filter((x) => x !== sug));
    if ((summary ?? []).length <= 1) onClose();
  };

  if (confirm) {
    const OPTIONS: Array<[Completion, string]> = [["all", "Wszystkie powtórzenia, dobra technika"], ["partial", "Nie wszystkie powtórzenia"], ["stopped", "Przerwałem(-am): zmęczenie lub dyskomfort"]];
    return (
      <Sheet title="Jak poszło?" onClose={onClose}>
        <p className="mb-1 text-sm text-muted">Zaznacz, co faktycznie zrobiłeś(-aś). Propozycję zwiększenia ciężaru pokażemy tylko, gdy potwierdzisz wszystkie powtórzenia z dobrą techniką.</p>
        <p className="mb-4 text-xs text-muted">Ból, zawroty głowy lub osłabienie: przerwij ćwiczenie. Jeśli objawy nie mijają, skonsultuj się z lekarzem.</p>
        {confirm.map((r) => (
          <div key={r.exerciseId} className="mb-3 rounded-2xl bg-canvas p-3">
            <div className="text-sm font-medium">{displayName(r.exerciseId)}</div>
            <div className="text-xs text-muted">Plan: {r.planned} · wpisano: {r.kg} kg</div>
            <details className="mt-2 rounded-xl bg-card px-3 py-2">
              <summary className="cursor-pointer text-sm text-muted">Szczegóły serii (opcjonalnie)</summary>
              <div className="mt-2 flex flex-col gap-2">
                {Array.from({ length: r.sets }, (_, si) => {
                  const cur = setLogs[r.exerciseId]?.[si] ?? {};
                  const upd = (patch: PerformedSet) => { const arr = [...(setLogs[r.exerciseId] ?? Array.from({ length: r.sets }, () => ({} as PerformedSet)))]; arr[si] = { ...cur, ...patch }; setSetLogs({ ...setLogs, [r.exerciseId]: arr }); };
                  return (
                    <div key={si} className="flex items-center gap-2 text-sm">
                      <span className="w-12 shrink-0 text-xs text-muted">Seria {si + 1}</span>
                      <input inputMode="numeric" aria-label={`Seria ${si + 1}: powtórzenia`} placeholder="powt." value={cur.reps ?? ""} onChange={(e) => upd({ reps: Number(e.target.value) || undefined })} className="w-14 rounded-lg bg-canvas px-2 py-1.5 text-right outline-none" />
                      <input inputMode="decimal" aria-label={`Seria ${si + 1}: kg`} placeholder={String(r.kg)} value={cur.kg ?? ""} onChange={(e) => upd({ kg: Number(e.target.value.replace(",", ".")) || undefined })} className="w-14 rounded-lg bg-canvas px-2 py-1.5 text-right outline-none" />
                      <div className="flex gap-1" role="group" aria-label={`Seria ${si + 1}: zapas powtórzeń`}>
                        {[0, 1, 2, 3].map((n) => (
                          <button key={n} type="button" aria-pressed={cur.rir === n} onClick={() => upd({ rir: cur.rir === n ? undefined : n })} className={`h-8 w-8 rounded-lg text-xs ${cur.rir === n ? "bw-sel font-medium" : "bg-canvas"}`}>{n === 3 ? "3+" : n}</button>
                        ))}
                      </div>
                    </div>
                  );
                })}
                <p className="text-xs text-muted">RIR = ile powtórzeń jeszcze byś zrobił(-a): 0 to upadek.</p>
              </div>
            </details>
            <div className="mt-2 flex flex-col gap-1.5" role="radiogroup" aria-label={`Wykonanie: ${displayName(r.exerciseId)}`}>
              {OPTIONS.map(([c, t]) => (
                <button key={c} role="radio" aria-checked={report[r.exerciseId] === c} onClick={() => setReport({ ...report, [r.exerciseId]: c })}
                  className={`rounded-xl px-3 py-2 text-left text-sm ${report[r.exerciseId] === c ? "bw-sel font-medium" : "bg-card text-ink"}`}>{t}</button>
              ))}
            </div>
          </div>
        ))}
        <button onClick={() => save(confirm)} className="mt-2 w-full rounded-2xl bw-grad py-4 text-base font-medium">Zapisz</button>
        <p className="mt-2 text-center text-xs text-muted">Bez zaznaczenia ciężar zostaje bez zmian i nie liczymy z niego siły maksymalnej.</p>
      </Sheet>
    );
  }

  if (summary) {
    return (
      <Sheet title="Dobra robota" onClose={onClose}>
          <p className="mb-4 text-sm text-muted">Propozycje na następną sesję – to ostrożne podpowiedzi, wybór należy do Ciebie.</p>
          {summary.map((sug) => (
            <div key={sug.exerciseId} className="mb-3 rounded-2xl bg-canvas p-3">
              <div className="text-sm font-medium">{displayName(sug.exerciseId)}</div>
              <div className="text-xs text-muted">{sug.from} kg · {sug.text}</div>
              <div className="mt-2 flex flex-col gap-1.5">
                {sug.options.includes("raise") && <button onClick={() => decide(sug, "raise")} className="rounded-xl bw-grad py-2 text-sm font-medium">Zwiększam do {sug.to} kg</button>}
                <button onClick={() => decide(sug, "stay")} className="rounded-xl bg-card py-2 text-sm">Zostaję przy {sug.from} kg</button>
                {sug.lowerTo && <button onClick={() => decide(sug, "lower")} className="rounded-xl bg-card py-2 text-sm">Obniżam do {sug.lowerTo} kg</button>}
                <div className="grid grid-cols-2 gap-1.5">
                  <button onClick={() => decide(sug, "swap")} className="rounded-xl bg-card py-2 text-sm text-muted">Zmienię ćwiczenie</button>
                  <button onClick={() => decide(sug, "skip")} className="rounded-xl bg-card py-2 text-sm text-muted">Pomijam</button>
                </div>
              </div>
            </div>
          ))}
      </Sheet>
    );
  }


  const club = view === "club" || !s;
  return (
    <>
    <Sheet title={club ? "Club Training" : (adapted?.name ?? SESSION_KIND_EN[s.kind] ?? KIND_TITLE[s.kind])} onClose={onClose}>
        {both && <DayTabs own={KIND_TITLE[s!.kind]!} view={view} onView={setView} />}
        {!club && suggestRest && restChoice === "ask" && (
          <div className="bw-rise mt-3 rounded-2xl border border-hairline bg-canvas p-4" role="region" aria-label="Propozycja regeneracji">
            <p className="text-[15px] font-semibold leading-snug">Dziś proponujemy regenerację</p>
            <p className="mt-1 text-sm text-muted">Słaba regeneracja i gorsze samopoczucie. Ty decydujesz.</p>
            <div className="mt-3 flex gap-2">
              <button onClick={() => setRestChoice("rest")} className="flex-1 rounded-xl bw-grad py-3 text-sm font-medium">Regeneracja</button>
              <button onClick={() => setRestChoice("train")} className="flex-1 rounded-xl bg-card py-3 text-sm">Lżejsza sesja</button>
            </div>
          </div>
        )}
        {!club && suggestRest && restChoice === "rest" && (
          <p className="mt-3 text-sm text-muted">Zamieniono na regenerację. <button onClick={() => setRestChoice("train")} className="underline">Wróć do sesji</button></p>
        )}
        {decision.status !== "blocked" && decision.reasonCodes.filter((c) => c !== "SAFETY_STOP").slice(0, 2).map((c) => (
          <p key={c} className="mt-3 rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-muted">{REASON_CODES[c].pl}</p>
        ))}
        {decision.status === "blocked" ? (
          <div className="min-h-[34vh]" role="alert">
            <p className="mt-3 rounded-2xl bg-canvas p-4 text-[15px] leading-snug">{decision.messagePl}</p>
            <p className="mt-3 text-sm text-muted">{REASON_CODES.SAFETY_STOP.pl} Zmień odpowiedź w check-inie na Starcie, gdy objawy miną.</p>
            <button onClick={onClose} className="mt-6 w-full rounded-2xl bw-grad py-4 text-base font-medium">Zamknij</button>
          </div>
        ) : club ? (
          <div className="min-h-[34vh]">
            <p className="mt-3 text-[15px] leading-snug">Ten trening prowadzi trener klubu.</p>
            <p className="mt-2 text-sm text-muted">Planuję najwyżej dwa treningi dziennie: klubowy i jeden indywidualny.</p>
            {!s && <button onClick={onClose} className="mt-6 w-full rounded-2xl bw-grad py-4 text-base font-medium">OK</button>}
          </div>
        ) : adapted ? (
          <>
            <p className="-mt-2 mb-1 text-sm text-muted">
              {[adapted.sub, found?.deload ? "tydzień rozładowania" : ""].filter(Boolean).join(" · ")}
            </p>
            {module === "sprint" && plan && (() => {
              const m = sprintMetrics(plan.blocks.flatMap((b) => b.items));
              const parts = [m.accelM ? `przyspieszenie ${m.accelM} m` : "", m.flyM ? `prędkość lotna ${m.flyM} m` : "", m.curveM ? `łuk ${m.curveM} m` : ""].filter(Boolean);
              return parts.length ? <p className="mt-3 rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-muted">Sprint w planie: {parts.join(" · ")}.{m.flyM ? " Po sprintach lotnych dłuższa przerwa." : ""}</p> : null;
            })()}
            {adapted.notes.map((n) => (
              <p key={n} className="mt-3 rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-muted">{n}</p>
            ))}
            <SessionBlocks blocks={adapted.blocks} mode={module === "strength" ? "alternate" : "sequence"} log={log} weights={weights} onWeight={(k, v) => setWeights({ ...weights, [k]: v })} onOpen={(id, note) => setInfo({ id, note })} onChange={(id) => setChangeMode({ kind: "item", itemId: id })} />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setChangeMode({ kind: "add" })} className="rounded-xl bg-canvas py-2.5 text-sm">Dodaj ćwiczenie</button>
              {plan && plan.omitted.some((o) => o.code === "no_setup") && <button type="button" onClick={() => setChangeMode({ kind: "omitted" })} className="rounded-xl bg-canvas py-2.5 text-sm">Brak sprzętu: {plan.omitted.filter((o) => o.code === "no_setup").length}</button>}
            </div>
            {module === "sprint" && day.phase !== "MD-1" && (
              <button type="button" onClick={() => setStartSignals(true)} className="mt-3 w-full rounded-xl bg-canvas py-2.5 text-sm font-medium text-accent">Starty na sygnał (kolor i dźwięk)</button>
            )}
            {startSignals && <SignalTrainer title="Starty na sygnał" onClose={() => setStartSignals(false)} />}
            {module === "sprint" && (
              <div className="mt-3 rounded-2xl border border-hairline bg-canvas p-3">
                <p className="text-sm font-medium">Analiza sprintu z nagrania</p>
                <p className="mt-0.5 text-xs text-muted">Splity, prędkość, kontakty stóp i szkielet. Kamera na statywie, film zostaje w telefonie.</p>
                <div className="mt-2 flex gap-2">
                  <button type="button" onClick={() => setSprintCam(true)} className="flex-1 rounded-xl bw-grad py-2.5 text-sm font-medium">Nagraj</button>
                  <button type="button" onClick={() => setSprintGallery(true)} className="flex-1 rounded-xl bg-card py-2.5 text-sm">Z galerii</button>
                </div>
                {sprintSaved && <p className="mt-2 text-xs text-muted">Zapisano w Lab jako oszacowanie z nagrania.</p>}
              </div>
            )}
            {ops.length > 0 && <button type="button" onClick={() => { setOps([]); if (module) savePlanOps(day.date, module, planKey, []); updateEx({ ...exState, prefs: Object.fromEntries(Object.entries(exState.prefs).filter(([, p]) => p.since !== day.date)) }); }} className="mt-2 block text-xs text-muted underline">Przywróć plan sprzed zmian ({ops.length})</button>}
            <button type="button" onClick={() => setGearOpen(true)} className="mt-2 text-xs text-muted underline">Mój sprzęt (gumy, hantle i inne)</button>
          </>
        ) : run ? (
          <>
            <p className="text-sm text-muted">{run.title}</p>
            <MasCard mas={mas} onChange={setMas} />
            {!run.noGps && (
              <button onClick={() => setRunning(true)} className="mt-3 w-full rounded-2xl bw-grad py-3 text-sm font-medium">
                {run.isTest ? "Rozpocznij test z GPS" : "Rozpocznij bieg z GPS"}
              </button>
            )}
            {hasNonRun && !run.isTest && (
              <button type="button" onClick={() => setNoRun(!noRun)} className="mt-2 w-full rounded-2xl bg-canvas py-3 text-sm">{noRun ? "Wróć do biegu" : "Dziś bez biegu (rower / wioślarz)"}</button>
            )}
            {running && (
              <RunTracker
                session={run}
                onClose={() => setRunning(false)}
                onFinish={(r) => {
                  if (run.isTest && r.distanceAt5min) setMas(saveMasDistance(Math.round(r.distanceAt5min)));
                  setRunning(false);
                }}
              />
            )}
            {run.notes.map((n) => (
              <p key={n} className="mt-3 rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-muted">{n}</p>
            ))}
            <div className="mt-4 rounded-2xl bg-canvas p-3 text-sm">
              <div className="text-xs text-muted">Rozgrzewka</div>
              <div>{run.warmup}</div>
              {!run.isTest && <button onClick={() => setRunTimer("warm")} className="mt-2 mr-4 text-xs font-medium text-accent">Start z licznikiem (ok. {warmupTotalMin(RUN_WARMUP)} min)</button>}
              <button onClick={() => setWarmSignals(true)} className="mt-2 text-xs font-medium text-accent">Dodaj 2 min gry reakcyjnej</button>
              {warmSignals && <SignalTrainer title="Gra reakcyjna" onClose={() => setWarmSignals(false)} />}
            </div>
            {run.blocks.map((b) => (
              <div key={b.label} className="mt-3 rounded-2xl bg-canvas p-3 text-sm">
                <div className="font-medium">{b.label}</div>
                <div className="text-xs text-muted">
                  {b.reps > 1 ? `${b.sets > 1 ? `${b.sets} serie × ` : ""}${b.reps} powt. · praca ${b.workS} s, przerwa ${b.restS} s` : `${Math.round(b.workS / 60)} min`}
                  {" · "}tempo {b.paceText}{b.distanceM > 0 ? ` · ok. ${b.distanceM} m${b.reps > 1 ? " na odcinek" : ""}` : ""}
                </div>
              </div>
            ))}
            {!run.isTest && !run.noGps && (
              <div className="mt-3 flex gap-1.5 rounded-xl bg-canvas p-1" role="group" aria-label="Odmiana interwałów">
                {([["standard", "Standard"], ["30_30", "30/30"], ["ball", "Z piłką"]] as const).map(([k, t]) => (
                  <button key={k} onClick={() => setRunAlt(k)} aria-pressed={runAlt === k} className={`flex-1 rounded-lg py-1.5 text-sm ${runAlt === k ? "bg-card font-medium shadow-sm" : "text-muted"}`}>{t}</button>
                ))}
              </div>
            )}
            {!run.isTest && (
              <div className="mt-3 rounded-2xl bg-canvas p-3 text-sm">
                <div className="text-xs text-muted">Schłodzenie</div>
                <div>5 min truchtu lub marszu i krótkie rozciąganie.</div>
                <button onClick={() => setRunTimer("cool")} className="mt-2 text-xs font-medium text-accent">Start z licznikiem (ok. {warmupTotalMin(RUN_COOLDOWN)} min)</button>
              </div>
            )}
            {runTimer && <WarmupTimer steps={runTimer === "warm" ? RUN_WARMUP : RUN_COOLDOWN} onClose={() => setRunTimer(null)} />}
          </>
        ) : s?.kind === "technique" ? (
          <>
            {position && age ? <TechniqueSession day={day} checkIn={checkIn} position={position} age={age} onInvite={setInviteDrill} /> : <p className="text-sm text-muted">Uzupełnij pozycję i wiek w profilu, aby dobrać technikę.</p>}
            <details className="mt-5"><summary className="cursor-pointer text-sm text-muted">Dodatkowe narzędzia i szkice ćwiczeń</summary>
            <Group label="Narzędzia">
              <ListRow index={0} title="Bodźce" sub="Strzałki, kolory, liczby – reakcja i decyzja, poziomo" onTap={() => setTool("stim")} />
              <ListRow index={1} title="Losowanie" sub="Kolor, numer, strona lub kierunek jednym dotknięciem" onTap={() => setTool("draw")} />
            </Group>
            <p className="text-sm text-muted">Szkice do przeglądu trenera</p>
            <div className="mt-4 flex flex-col gap-5">
              <div className="-mb-2 flex flex-wrap gap-2">
                {DRILL_GROUPS.filter(([g]) => myDrills.some((d) => d.group === g)).map(([g, t]) => (
                  <button key={g} onClick={() => setGroup(g)} className={`rounded-full border px-3.5 py-2 text-sm ${(myGroup === g) ? "bw-sel font-medium" : "border-hairline bg-canvas"}`}>{t}</button>
                ))}
              </div>
              {myDrills.filter((d) => d.group === myGroup).map((d) => (
                <div key={d.id}>
                  <div className="mb-2 text-sm font-medium">{d.title}</div>
                  <DrillPreview drill={d} onOpen={() => setFullDrill(d)} />
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <button onClick={() => setHalfDrill(d)} className="rounded-xl bg-canvas py-2.5 text-sm font-medium text-accent active:scale-[0.98]">Na połowie boiska</button>
                    <button onClick={() => setInviteDrill(d)} className="rounded-xl bg-canvas py-2.5 text-sm font-medium text-accent active:scale-[0.98]">Zaproś partnera</button>
                  </div>
                  <p className="mt-2 text-xs text-muted">{d.dose}</p>
                  <ul className="mt-1 list-disc pl-4 text-sm">
                    {d.points.map((p) => <li key={p}>{p}</li>)}
                  </ul>
                </div>
              ))}
              <CueTrainer />
            </div>
            </details>
          </>
        ) : s?.kind === "recovery" ? (
          <>
            <p className="text-sm text-muted">{rec.title} · ok. {rec.minutes} min</p>
            <h3 className="mb-1 mt-4 text-sm font-semibold">Najważniejsze</h3>
            <ul className="list-disc pl-4 text-sm">{rec.foundation.map((x) => <li key={x}>{x}</li>)}</ul>
            <h3 className="mb-1 mt-4 text-sm font-semibold">Lekka mobilność (opcjonalnie)</h3>
            <ul className="text-sm">{RECOVERY_MOBILITY.map((id) => <li key={id}><button type="button" onClick={() => setInfo({ id })} className="py-1 text-left text-accent">{displayName(id)}</button></li>)}</ul>
            {rec.optional.length > 0 && (
              <>
                <h3 className="mb-1 mt-4 text-sm font-semibold">Opcjonalnie</h3>
                <ul className="list-disc pl-4 text-sm text-muted">{rec.optional.map((x) => <li key={x}>{x}</li>)}</ul>
              </>
            )}
          </>
        ) : (
          <p className="mt-3 text-sm text-muted">
            Szablon tej sesji jest w przygotowaniu.
          </p>
        )}
        {!club && (
          <button
            onClick={finish}
            className="mt-6 w-full rounded-2xl bw-grad py-4 text-base font-medium"
          >
            Koniec sesji
          </button>
        )}
        {s && onSkipDay && s.kind !== "recovery" && s.kind !== "activation" && (
          <button onClick={onSkipDay} className="mt-2 w-full rounded-2xl bg-canvas py-3.5 text-sm font-medium text-ink">
            Nie mogę tego dnia
          </button>
        )}
    </Sheet>
    {sprintCam && <CameraCapture orientation="landscape" guide="Telefon na statywie z boku toru, prostopadle do biegu. Cały tor ze stożkami i cała sylwetka w kadrze." onClose={() => setSprintCam(false)} onDone={(r) => { setSprintCam(false); setSprintRec(r); }} />}
    {(sprintRec || sprintGallery) && (
      <SprintMeasure src={sprintRec?.url} srcFps={sprintRec?.fps}
        onResult={(r) => {
          const keys = ["sprint-10", "sprint-20", "sprint-30"];
          const evs = keys.flatMap((k, i) => { const v = r.splits?.[i]; return v !== undefined && Number.isFinite(v) ? [{ date: day.date, type: "lab" as const, key: k, value: Math.round(v * 1000) / 1000, method: "video_estimate" as const }] : []; });
          if (evs.length) { addEvents(evs); setSprintSaved(true); }
        }}
        onClose={() => { if (sprintRec) URL.revokeObjectURL(sprintRec.url); setSprintRec(null); setSprintGallery(false); }} />
    )}
    {gearOpen && (
      <Sheet title="Mój sprzęt" onClose={() => { setGearOpen(false); setExState(loadExerciseState()); }}>
        <p className="mb-3 text-sm text-muted">Zaznacz, co masz – dobierzemy ćwiczenia z gumami, hantlami i innym sprzętem. Niczego nie zakładamy za Ciebie.</p>
        <GearPicker />
      </Sheet>
    )}
    {changeMode && plan && <ExerciseChangeSheet mode={changeMode} session={plan} ctx={ctx} onApply={applyOp} onUnlock={unlock} onClose={() => setChangeMode(null)} />}
    {info && <ExerciseSheet id={info.id} note={info.note} onClose={() => setInfo(null)} />}
    {tool === "stim" && <StimuliTool onClose={() => setTool(null)} />}
    {tool === "draw" && <DrawTool onClose={() => setTool(null)} />}
    {halfDrill && (
      <Sheet title={halfDrill.title} onClose={() => setHalfDrill(null)}>
        <HalfPitchView drill={halfDrill} />
        <p className="mt-4 text-sm font-medium">Cel</p>
        <p className="text-sm text-ink/85">{halfDrill.goal}</p>
        <p className="mt-3 text-xs text-muted">{halfDrill.dose}</p>
        <ul className="mt-1 list-disc pl-4 text-sm">{halfDrill.points.map((p) => <li key={p}>{p}</li>)}</ul>
        <button onClick={() => { const d = halfDrill; setHalfDrill(null); setInviteDrill(d); }} className="bw-grad mt-5 w-full rounded-2xl py-3.5 text-base font-medium">Zaproś partnera do tego ćwiczenia</button>
      </Sheet>
    )}
    {fullDrill && <DrillFull drill={fullDrill} drills={myDrills.filter((d) => d.group === fullDrill.group)} groupTitle={DRILL_GROUPS.find(([g]) => g === fullDrill.group)?.[1]} onSelect={setFullDrill} onClose={() => setFullDrill(null)} onHalf={() => { setHalfDrill(fullDrill); setFullDrill(null); }} onInvite={() => { setInviteDrill(fullDrill); setFullDrill(null); }} />}
    {inviteDrill && <InviteComposer drill={inviteDrill} name={inviterName} age={age} onClose={() => setInviteDrill(null)} />}
    </>
  );
}

/** Przełącznik dnia z dwoma treningami: indywidualny / klubowy. */
function DayTabs({ own, view, onView }: { own: string; view: "own" | "club"; onView: (v: "own" | "club") => void }) {
  const cls = (on: boolean) => `rounded-xl py-1.5 text-sm ${on ? "bg-card font-medium shadow-sm" : "text-muted"}`;
  return (
    <div className="mb-3 grid grid-cols-2 gap-1 rounded-2xl bg-hairline/70 p-1">
      <button onClick={() => onView("own")} className={cls(view === "own")}>{own}</button>
      <button onClick={() => onView("club")} className={cls(view === "club")}>Klub</button>
    </div>
  );
}
