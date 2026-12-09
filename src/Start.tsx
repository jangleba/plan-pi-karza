import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { localISO, planForProfile, readinessScore, restSuggested, strainOf, weekStartOf } from "./engine";
import type { CheckIn, DayPlan, Profile } from "./engine";
import { Sheet } from "./Sheet";
import { LegalSheet } from "./legal/LegalUi";
import { EnglishCard } from "./english/EnglishCard";
import { DaySkipToggle } from "./DaySkipToggle";
import { GoalCard } from "./goal/GoalCard";
import { WeekCard } from "./week/WeekGate";
import { ExtraTile } from "./extra/ExtraCard";
import { KIND_LABEL } from "./kinds";
import { useSkippedVersion } from "./lib/skipped";
import { useExtrasVersion } from "./lib/extras";
import { MiniTile } from "./TileIcon";
import { rise } from "./ui";
import { loadReturnBreak, saveReturnBreak } from "./lib/returnStore";

// Moduł nauki ładuje się dopiero po otwarciu (osobny fragment pakietu): nie spowalnia strony głównej.
const EnglishModule = lazy(() => import("./english/EnglishModule"));

const LEVELS: Array<[1 | 2 | 3, string]> = [[1, "Słabo"], [2, "Średnio"], [3, "Dobrze"]];
const STRAIN = { none: "Pełna sesja", light: "Trochę lżej", heavy: "Wyraźnie lżej" } as const;

/** Pierścień gotowości; dotknięcie otwiera check-in. */
/** Liczba „doliczająca się” do celu (easeOutCubic). */
function useCountUp(to: number, run: boolean, ms = 800): number {
  const [v, setV] = useState(run ? 0 : to);
  const shown = useRef(v);
  shown.current = v;
  useEffect(() => {
    if (!run) { setV(to); return; }
    let raf = 0;
    const from = shown.current, t0 = performance.now(); // od aktualnej liczby (pierścień „spada” po dodaniu jednostki, a nie startuje od zera)
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      setV(Math.round(from + (to - from) * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, run, ms]);
  return v;
}

function Ring({ value, done, onTap, small = false }: { value: number; done: boolean; onTap: () => void; small?: boolean }) {
  const r = 70, c = 2 * Math.PI * r;
  const shown = useCountUp(value, done);
  return (
    <button onClick={onTap} className={`relative block shrink-0 ${small ? "h-[76px] w-[76px]" : "h-[116px] w-[116px]"}`} aria-label="Check-in">
      <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
        <circle cx="80" cy="80" r={r} fill="none" stroke="var(--color-hairline)" strokeWidth="11" />
        <circle cx="80" cy="80" r={r} fill="none" stroke="var(--color-accent)" strokeWidth="11" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={done ? c * (1 - value / 100) : c} style={{ transition: "stroke-dashoffset 0.9s cubic-bezier(0.2, 0.8, 0.2, 1)" }} />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`${small ? "text-[24px]" : "text-[34px]"} font-semibold leading-none tabular-nums tracking-tight`}>{done ? shown : "?"}</span>
        {!small && <span className="mt-1 text-[10px] text-muted">{done ? "gotowość" : "dotknij"}</span>}
      </span>
    </button>
  );
}

/** Kafelek „Dziś”: co jest w planie na dzisiaj; dotknięcie otwiera sesję w Planie. */
function TodayTile({ profile, index, onOpen }: { profile: Profile; index: number; onOpen: (d: DayPlan) => void }) {
  const skipV = useSkippedVersion(), extraV = useExtrasVersion(); // zgłoszenie „nie mogę” i własne jednostki przeliczają plan
  const today = localISO();
  const day = useMemo(() => planForProfile(profile, weekStartOf(today)).days.find((d) => d.date === today) ?? null, [profile, today, skipV, extraV]); // eslint-disable-line react-hooks/exhaustive-deps
  const s = day?.session;
  const title = !day ? "—" : day.isOff ? "Niedostępny" : day.isMatch ? "Mecz" : s ? KIND_LABEL[s.kind] : day.isClub ? "Trening klubowy" : "Wolne";
  const sub = !day ? "" : s ? (s.kind === "recovery" ? "lekki dzień" : s.variant === "light" ? "lżejsza wersja" : s.variant === "upper" ? "góra ciała" : day.isClub ? "+ trening klubowy" : "pełna sesja") : day.isMatch || day.isClub || day.isOff ? "" : "odpocznij";
  const open = !!day && (!!s || day.isClub);
  return <MiniTile kind="today" label="Dziś w planie" value={title} sub={sub || (open ? "" : "")} style={rise(index)} disabled={!open} onClick={() => day && onOpen(day)} ariaLabel="Dzisiejsza sesja" />;
}

function Choice({ label, value, onChange }: { label: string; value: 1 | 2 | 3; onChange: (v: 1 | 2 | 3) => void }) {
  return (
    <div className="mb-5">
      <div className="mb-2 text-sm text-muted">{label}</div>
      <div className="grid grid-cols-3 gap-2">
        {LEVELS.map(([v, t]) => (
          <button key={v} onClick={() => onChange(v)}
            className={`rounded-2xl py-3.5 text-sm font-medium ${value === v ? "bw-sel" : "bg-canvas text-ink"}`}>{t}</button>
        ))}
      </div>
    </div>
  );
}

export function Start({ profile, checkIn, effective, loadNote, checkedIn, onCheckIn, onSettings, onProfile, onOpenDay }: {
  profile: Profile; checkIn: CheckIn; /** Check-in po uwzględnieniu własnych jednostek (do pierścienia i opisu). */ effective: CheckIn; loadNote: string | null;
  checkedIn: boolean; onCheckIn: (c: CheckIn) => void; onSettings: () => void; onProfile?: () => void; onOpenDay: (d: DayPlan) => void;
}) {
  const [open, setOpen] = useState(false);
  const [safety, setSafety] = useState(false);
  const [english, setEnglish] = useState(false);
  const [englishTick, setEnglishTick] = useState(0);

  return (
    <main className="mx-auto max-w-md px-5 pb-32 pt-14">
      <div className="flex items-start justify-between">
        <p className="text-sm text-muted">{new Date().toLocaleDateString("pl-PL", { weekday: "long", day: "numeric", month: "long" })}</p>
        <div className="flex items-center gap-1">
        {onProfile && <button onClick={onProfile} aria-label="Profil i sprzęt" className="flex h-9 w-9 items-center justify-center rounded-full bg-canvas text-sm font-semibold text-ink">{(profile.name?.trim()[0] ?? "?").toUpperCase()}</button>}
        <button onClick={onSettings} aria-label="Ustawienia" className="-mr-2 -mt-2 rounded-full p-2 text-muted"><svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg></button>
        </div>
      </div>
      <h1 className="mb-6 text-[32px] font-semibold tracking-tight">{profile.name ? `Cześć, ${profile.name}` : "Dziś"}</h1>

      {(profile.goal === "return" || profile.goal2 === "return") && <ReturnQuestion />}

      <section className="bw-rise mb-3 flex items-center gap-4 rounded-[26px] bg-card px-4 py-3 shadow-[0_1px_2px_rgba(20,30,50,0.05)] ring-1 ring-black/[0.04]">
        <Ring small value={readinessScore(effective)} done={checkedIn} onTap={() => setOpen(true)} />
        <div className="min-w-0 flex-1">
          <p key={`${checkedIn}${strainOf(effective)}`} className="bw-pop text-[16px] font-semibold leading-tight tracking-tight">{!checkedIn ? "Jak się dziś czujesz?" : restSuggested(effective) ? "Dziś lżej" : STRAIN[strainOf(effective)]}</p>
          <p className="mt-0.5 text-[13px] leading-snug text-muted">{!checkedIn ? "Dotknij kółka." : restSuggested(effective) ? "Proponujemy regenerację." : "Gotowość orientacyjna."}</p>
          {loadNote && <p key={loadNote} className="bw-step mt-1 text-[12px] leading-snug text-muted">{loadNote}</p>}
        </div>
      </section>

      <WeekCard profile={profile} />

      <div className="mb-4 grid grid-cols-2 gap-3">
        <TodayTile profile={profile} index={1} onOpen={onOpenDay} />
        <EnglishCard tile index={2} onOpen={() => setEnglish(true)} refreshKey={englishTick} />
        <GoalCard profile={profile} tile index={3} />
        <ExtraTile index={4} />
      </div>
      <button onClick={() => setSafety(true)} className="mb-6 block w-full text-center text-[11px] text-muted underline">Zasady bezpieczeństwa</button>
      {english && (
        <Suspense fallback={<div className="fixed inset-0 z-30 flex items-center justify-center bg-canvas text-sm text-muted" role="status">Ładowanie…</div>}>
          <EnglishModule onClose={() => { setEnglish(false); setEnglishTick((t) => t + 1); }} />
        </Suspense>
      )}

      {safety && <LegalSheet kind="safety" onClose={() => setSafety(false)} />}
      {open && (
        <Sheet title="Jak się czujesz?" onClose={() => setOpen(false)}>
          <Choice label="Samopoczucie" value={checkIn.feeling} onChange={(v) => onCheckIn({ ...checkIn, feeling: v })} />
          <Choice label="Regeneracja po wczoraj" value={checkIn.recovery} onChange={(v) => onCheckIn({ ...checkIn, recovery: v })} />
          <div className="mb-6 flex flex-col gap-3">
            <div className="rounded-2xl bg-canvas p-3.5">
              <p className="mb-2 text-sm font-medium">Coś Cię boli lub źle się czujesz?</p>
              <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Objawy">
                {([[undefined, "Nie"], ["pain", "Nowy ból lub uraz"], ["severe", "Źle się czuję"]] as const).map(([v, t]) => (
                  <button key={t} aria-pressed={checkIn.symptom === v} onClick={() => { const { symptom: _s, ...rest } = checkIn; onCheckIn(v ? { ...rest, symptom: v } : rest); }}
                    className={`rounded-xl px-1 py-2.5 text-xs ${checkIn.symptom === v ? "bw-sel font-medium" : "bg-card text-ink"}`}>{t}</button>
                ))}
              </div>
            </div>
            <button onClick={() => onCheckIn({ ...checkIn, less: !checkIn.less })}
              className={`w-full rounded-2xl py-3.5 text-sm font-medium ${checkIn.less ? "bw-sel" : "bg-canvas text-ink"}`}>
              Dziś mniej
            </button>
            <DaySkipToggle profile={profile} />
          </div>
          <button onClick={() => { onCheckIn(checkIn); setOpen(false); }} className="w-full bw-grad rounded-2xl py-4 text-base font-medium">Gotowe</button>
        </Sheet>
      )}
    </main>
  );
}

/** Cel „powrót po przerwie": pytamy o powód. Uraz lub choroba = bez sprintu, skoków i interwałów do potwierdzenia przez lekarza. */
function ReturnQuestion() {
  const [b, setB] = useState(loadReturnBreak);
  const set = (reason: "rest" | "injury" | "illness") => { const n = { reason, cleared: false }; saveReturnBreak(n); setB(n); };
  const clear = () => { const n = { reason: b!.reason, cleared: true }; saveReturnBreak(n); setB(n); };
  const opts: Array<["rest" | "injury" | "illness", string]> = [["rest", "Zwykła przerwa"], ["injury", "Kontuzja"], ["illness", "Choroba"]];
  return (
    <section className="mb-3 rounded-[26px] bg-card p-4 ring-1 ring-black/[0.04]">
      <p className="text-[15px] font-semibold">Dlaczego miałeś przerwę?</p>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {opts.map(([v, t]) => <button key={v} aria-pressed={b?.reason === v} onClick={() => set(v)} className={`rounded-xl px-1 py-2.5 text-xs ${b?.reason === v ? "bw-sel font-medium" : "bg-canvas text-ink"}`}>{t}</button>)}
      </div>
      {b && b.reason !== "rest" && (b.cleared
        ? <p className="mt-2 text-[13px] text-muted">Zaznaczono zgodę lekarza lub fizjoterapeuty. Wracamy stopniowo.</p>
        : <div className="mt-2 text-[13px] leading-snug text-muted">
            <p>Do czasu zgody lekarza lub fizjoterapeuty plan nie zawiera sprintu, skoków ani intensywnych interwałów.</p>
            <button onClick={clear} className="mt-2 rounded-xl bg-canvas px-3 py-2 text-xs font-medium text-ink">Mam zgodę lekarza lub fizjoterapeuty</button>
          </div>)}
    </section>
  );
}
