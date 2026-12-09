import { useEffect, useMemo, useRef, useState } from "react";
import { ACTION_LABEL, ARROW_OF, SIGNAL_COLORS, cueSeries, makeRule, signalInsights, type Cue, type Rule, type SignalMode } from "./engine/signals";
import { localISO } from "./engine";
import { Overlay } from "./Overlay";
import { addSignal, loadSignals } from "./lib/signalStore";

const seed = () => Math.floor(Math.random() * 1e9) + 1;
const MODES: Array<[SignalMode, string, string]> = [["colors", "Kolor = kierunek", "Kolor mówi, dokąd biec lub podać. Reguła zmienia się co serię."], ["arrows", "Strzałki", "Strzałka pokazuje kierunek."], ["digits", "Cyfry", "Cyfra to numer zawodnika lub liczba dotknięć."]];

/** Sygnał na cały ekran widoczny z kilku metrów: kolor, strzałka lub cyfra, z dźwiękiem. Opcjonalnie liczy poprawne reakcje (zadanie podwójne: piłka + sygnał). */
export function SignalTrainer({ title = "Sygnały", defaultDual = false, onClose }: { title?: string; defaultDual?: boolean; onClose: () => void }) {
  const [mode, setMode] = useState<SignalMode>("colors");
  const [everyS, setEveryS] = useState(3);
  const [seriesN, setSeriesN] = useState(4);
  const [perSeries, setPerSeries] = useState(8);
  const [sound, setSound] = useState(true);
  const [dual, setDual] = useState(defaultDual);
  const [stage, setStage] = useState<"setup" | "rule" | "run" | "done">("setup");
  const [s, setS] = useState(0);
  const [rule, setRule] = useState<Rule>(() => makeRule(seed()));
  const [cues, setCues] = useState<Cue[]>([]);
  const [i, setI] = useState(-1);
  const [correct, setCorrect] = useState(0);
  const [answered, setAnswered] = useState(false);
  const total = useRef(0);
  const prevPct = useMemo(() => { const l = loadSignals().filter((r) => r.correct !== null).slice(-1)[0]; return l ? Math.round((l.correct! / Math.max(1, l.cues)) * 100) : null; }, []);
  const audio = useRef<AudioContext | null>(null);

  const beep = (f: number) => {
    if (!sound) return;
    try {
      audio.current ??= new AudioContext();
      const a = audio.current, o = a.createOscillator(), g = a.createGain();
      o.frequency.value = f; g.gain.value = 0.15; o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + 0.12);
    } catch { /* brak dźwięku */ }
  };

  const startSeries = (n: number, prev?: Rule) => {
    const r = makeRule(seed(), prev);
    setRule(r); setS(n); setCues(cueSeries(seed(), r, perSeries)); setI(-1); setStage(mode === "colors" ? "rule" : "run");
  };
  const begin = () => { total.current = 0; setCorrect(0); startSeries(0); };

  useEffect(() => {
    if (stage !== "run") return;
    setI(0);
    const id = setInterval(() => setI((k) => k + 1), everyS * 1000);
    return () => clearInterval(id);
  }, [stage, s, everyS]);

  useEffect(() => {
    if (stage !== "run" || i < 0) return;
    if (i >= cues.length) {
      if (s + 1 >= seriesN) { finish(); } else startSeries(s + 1, rule);
      return;
    }
    setAnswered(false);
    total.current += 1;
    const c = cues[i]!;
    beep(SIGNAL_COLORS.find((x) => x.id === c.colorId)!.freq);
    try { navigator.vibrate?.(30); } catch { /* brak wibracji */ }
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  const result = () => ({ date: localISO(), mode, dual, series: seriesN, cues: total.current, correct: dual ? correct : null, everyS });
  const finish = () => { addSignal(result()); setStage("done"); };

  const cue = i >= 0 && i < cues.length ? cues[i]! : null;
  const col = cue && SIGNAL_COLORS.find((x) => x.id === cue.colorId)!;
  const mark = (ok: boolean) => { if (answered) return; setAnswered(true); if (ok) setCorrect((n) => n + 1); };

  return (
    <Overlay>
      <div className="bw-sheet fixed inset-0 z-50 flex select-none flex-col bg-card" style={stage === "run" && col && mode !== "digits" ? { background: mode === "colors" ? col.hex : "#111" } : undefined}>
        {stage === "setup" && (
          <div className="flex-1 overflow-y-auto p-4 pb-8">
            <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-semibold">{title}</h2><button onClick={onClose} className="text-sm text-muted">Zamknij</button></div>
            <p className="mb-3 text-[15px] leading-snug">Ustaw telefon tak, żeby ekran był widoczny z kilku metrów. Sygnał pojawia się co kilka sekund.</p>
            <div className="space-y-2">{MODES.map(([m, t, d]) => (
              <button key={m} onClick={() => setMode(m)} className={`w-full rounded-2xl p-3.5 text-left ${mode === m ? "bg-[#dbe7f7] ring-1 ring-[#2f6fb3]/40" : "bg-canvas"}`}><span className="block text-[15px] font-semibold">{t}</span><span className="block text-xs text-muted">{d}</span></button>
            ))}</div>
            <label className="mt-4 flex items-center justify-between text-sm"><span>Co {everyS} s</span><input type="range" min={1} max={6} step={0.5} value={everyS} onChange={(e) => setEveryS(Number(e.target.value))} /></label>
            <label className="mt-2 flex items-center justify-between text-sm"><span>Serie: {seriesN}</span><input type="range" min={2} max={8} value={seriesN} onChange={(e) => setSeriesN(Number(e.target.value))} /></label>
            <label className="mt-2 flex items-center justify-between text-sm"><span>Sygnałów w serii: {perSeries}</span><input type="range" min={4} max={16} value={perSeries} onChange={(e) => setPerSeries(Number(e.target.value))} /></label>
            <label className="mt-3 flex items-center justify-between rounded-2xl bg-canvas px-3 py-2.5 text-sm"><span>Dźwięk i wibracja</span><input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} className="h-5 w-5" /></label>
            <label className="mt-2 flex items-center justify-between rounded-2xl bg-canvas px-3 py-2.5 text-sm"><span><span className="block font-medium">Z piłką: liczę poprawne reakcje</span><span className="block text-xs text-muted">Partner (lub Ty) po każdym sygnale dotyka Dobrze albo Błąd.</span></span><input type="checkbox" checked={dual} onChange={(e) => setDual(e.target.checked)} className="h-5 w-5" /></label>
            <button onClick={begin} className="mt-5 w-full rounded-2xl bw-grad py-4 text-base font-medium">Start</button>
          </div>
        )}
        {stage === "rule" && (
          <div className="flex flex-1 flex-col justify-center p-6 text-center">
            <p className="text-sm text-muted">Seria {s + 1} z {seriesN}. Zapamiętaj regułę:</p>
            <ul className="mx-auto mt-4 w-full max-w-xs space-y-2">{SIGNAL_COLORS.map((c) => (
              <li key={c.id} className="flex items-center justify-between rounded-2xl px-4 py-3 text-white" style={{ background: c.hex }}><span className="font-semibold">{c.name}</span><span className="text-lg font-semibold">{ARROW_OF[rule.map[c.id]!]} {ACTION_LABEL[rule.map[c.id]!]}</span></li>
            ))}</ul>
            <button onClick={() => setStage("run")} className="mx-auto mt-6 w-full max-w-xs rounded-2xl bw-grad py-4 text-base font-medium">Zaczynamy serię</button>
          </div>
        )}
        {stage === "run" && (
          <div className="relative flex flex-1 flex-col items-center justify-center">
            <div className="absolute left-4 top-4 text-sm font-medium text-white/90 mix-blend-difference">Seria {s + 1}/{seriesN} · {Math.min(i + 1, cues.length)}/{cues.length}</div>
            <button onClick={finish} className="absolute right-4 top-4 text-sm font-medium text-white/90 mix-blend-difference">Zakończ</button>
            {cue && mode === "colors" && <div className="text-[28px] font-semibold text-white/0" aria-hidden>.</div>}
            {cue && mode === "arrows" && <div className="text-[44vw] font-semibold leading-none text-white">{ARROW_OF[cue.action]}</div>}
            {cue && mode === "digits" && <div className="text-[44vw] font-semibold leading-none text-ink">{cue.digit}</div>}
            {cue && mode === "colors" && <div className="absolute bottom-24 flex gap-2 opacity-70">{SIGNAL_COLORS.map((c) => <span key={c.id} className="rounded-full bg-black/25 px-2.5 py-1 text-xs text-white">{ARROW_OF[rule.map[c.id]!]}</span>)}</div>}
            {dual && (
              <div className="absolute inset-x-4 bottom-6 grid grid-cols-2 gap-3">
                <button onClick={() => mark(true)} disabled={answered} className="rounded-2xl bg-white/90 py-4 text-base font-semibold text-[#1f7a4b] disabled:opacity-50">Dobrze</button>
                <button onClick={() => mark(false)} disabled={answered} className="rounded-2xl bg-white/90 py-4 text-base font-semibold text-[#b3382f] disabled:opacity-50">Błąd</button>
              </div>
            )}
          </div>
        )}
        {stage === "done" && (
          <div className="flex-1 overflow-y-auto p-4 pb-8 text-center">
            <h2 className="mt-8 text-lg font-semibold">Koniec</h2>
            {dual && <p className="mt-3 text-[44px] font-semibold leading-none tabular-nums">{correct}<span className="text-xl font-normal text-muted"> / {total.current}</span></p>}
            <div className="mt-5 rounded-2xl bg-canvas p-4 text-left"><p className="mb-2 text-sm font-semibold">Wnioski</p>
              <ul className="space-y-2">{signalInsights(result(), prevPct).map((t, k) => <li key={k} className="text-[14px] leading-snug">{t}</li>)}</ul></div>
            <button onClick={() => setStage("setup")} className="mt-6 w-full rounded-2xl bw-grad py-4 text-base font-medium">Jeszcze raz</button>
            <button onClick={onClose} className="mt-2 w-full py-3 text-sm text-muted">Zamknij</button>
          </div>
        )}
      </div>
    </Overlay>
  );
}
