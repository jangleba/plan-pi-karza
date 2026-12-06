import { useEffect, useMemo, useRef, useState } from "react";
import { localISO } from "../engine";
import { figureEight, pursuitRounds, reactionPlan, saccadeTargets, schulteGrid, scoreReaction, summarizeVision, visionInsights, VISION_INFO, type VisionKind, type VisionResult, type VisionStats } from "../engine/vision";
import { nextQuestion, type QuizQuestion } from "../engine/sim";
import { Board } from "../iq/Quiz";
import { Overlay } from "../Overlay";
import { addVision, loadVision } from "./store";

const KINDS: VisionKind[] = ["saccade", "pursuit", "reaction", "memory", "schulte"];
const seed = () => Math.floor(Math.random() * 1e9) + 1;
const fmt = (k: VisionKind, n: number) => (k === "schulte" ? `${n.toFixed(1)} s` : k === "reaction" ? `${n} ms` : `${n}`);
const Disclaimer = () => <p className="mt-4 text-xs leading-snug text-muted">To trening uwagi i szybkości reakcji, nie badanie wzroku ani terapia. Przerwij, gdy poczujesz ból głowy lub zawroty. Wada wzroku: ćwicz w okularach lub soczewkach.</p>;

/** Sekcja „Wzrok i skanowanie” w zakładce IQ: lista ćwiczeń z ostatnim i najlepszym wynikiem. */
export function VisionSection() {
  const [open, setOpen] = useState<VisionKind | null>(null);
  const [tick, setTick] = useState(0);
  const sum = useMemo(() => summarizeVision(loadVision()), [tick, open]);
  return (
    <section className="mt-6">
      <h2 className="mb-1 text-lg font-semibold">Wzrok i skanowanie</h2>
      <p className="mb-3 text-xs text-muted">Krótkie ćwiczenia uwagi, 1 minuta każde. Najlepiej 2–3 razy w tygodniu.</p>
      <ul className="space-y-2">
        {KINDS.map((k) => {
          const i = VISION_INFO[k], s = sum.find((x) => x.kind === k);
          return (
            <li key={k}>
              <button onClick={() => setOpen(k)} className="flex w-full items-center justify-between rounded-2xl bg-card px-4 py-3 text-left shadow-[0_1px_2px_rgba(20,30,50,0.05)] ring-1 ring-black/[0.04] active:scale-[0.99]">
                <span className="pr-3"><span className="block text-[15px] font-semibold">{i.title}</span><span className="block text-xs text-muted">{i.what}</span></span>
                <span className="shrink-0 text-right text-xs text-muted">{s ? <>rekord<span className="block text-[15px] font-semibold tabular-nums text-ink">{fmt(k, s.best.score)}</span></> : "›"}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {open && <Exercise kind={open} onClose={() => { setOpen(null); setTick((t) => t + 1); }} />}
    </section>
  );
}

function Exercise({ kind, onClose }: { kind: VisionKind; onClose: () => void }) {
  const info = VISION_INFO[kind];
  const [stage, setStage] = useState<"intro" | "run" | "done">("intro");
  const [res, setRes] = useState<{ score: number; detail: string; stats: VisionStats } | null>(null);
  const [run, setRun] = useState(0);
  const prev = useMemo(() => summarizeVision(loadVision()).find((x) => x.kind === kind), [kind, stage]);
  const finish = (score: number, detail: string, stats: VisionStats, save = true) => {
    if (save) addVision({ date: localISO(), kind, score, detail } as VisionResult);
    setRes({ score, detail, stats }); setStage("done");
  };
  const better = res && prev ? (info.higherIsBetter ? res.score > prev.best.score : res.score < prev.best.score) : false;
  return (
    <Overlay>
      <div className="bw-sheet fixed inset-0 z-50 flex flex-col overflow-y-auto bg-card p-4 pb-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{info.title}</h2>
          <button onClick={onClose} className="text-sm text-muted">Zamknij</button>
        </div>
        {stage === "intro" && (
          <div className="bw-rise">
            <p className="text-[15px] leading-snug">{info.what}</p>
            <ol className="mt-4 space-y-2">{info.how.map((h, i) => (
              <li key={i} className="flex gap-3 rounded-2xl bg-canvas p-3.5"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bw-grad text-xs font-semibold">{i + 1}</span><span className="text-[14px] leading-snug">{h}</span></li>
            ))}</ol>
            {prev && <p className="mt-3 text-sm text-muted">Rekord: {fmt(kind, prev.best.score)} · ostatnio: {fmt(kind, prev.last.score)}{prev.trend ? ` · trend: ${prev.trend === "up" ? "w górę" : prev.trend === "down" ? "w dół" : "bez zmian"}` : ""}</p>}
            <button onClick={() => { setRun((r) => r + 1); setStage("run"); }} className="mt-5 w-full rounded-2xl bw-grad py-4 text-base font-medium">Start</button>
            <Disclaimer />
          </div>
        )}
        {stage === "run" && (
          kind === "saccade" ? <Saccade key={run} onEnd={(h, m) => finish(h, `${m} pomyłek`, { hits: h, misses: m })} /> :
          kind === "pursuit" ? <Pursuit key={run} onEnd={(c, n) => finish(c, `z ${n}`, { n })} /> :
          kind === "reaction" ? <Reaction key={run} onEnd={(r) => r.medianMs === null ? finish(0, "brak trafień", {}, false) : finish(r.medianMs, `${r.misses} pominięć · ${r.falseAlarms} fałszywych`, { misses: r.misses, falseAlarms: r.falseAlarms })} /> :
          kind === "memory" ? <Memory key={run} onEnd={(c, n) => finish(c, `z ${n}`, { n })} /> :
          <Schulte key={run} onEnd={(s, e) => finish(s, `${e} pomyłek`, { errors: e })} />
        )}
        {stage === "done" && res && (
          <div className="bw-rise text-center">
            <p className="mt-6 text-[44px] font-semibold leading-none tabular-nums">{fmt(kind, res.score)}</p>
            <p className="mt-2 text-sm text-muted">{res.detail}</p>
            {better && <p className="mt-3 text-[15px] font-semibold text-[#2e9e62]">Nowy rekord</p>}
            {kind === "reaction" && res.score === 0 ? <p className="mt-3 text-sm">Nie było trafień. Dotykaj, gdy kółko jest zielone.</p> : (
              <div className="mt-5 rounded-2xl bg-canvas p-4 text-left">
                <p className="mb-2 text-sm font-semibold">Wnioski</p>
                <ul className="space-y-2">{visionInsights(kind, res.score, res.stats, prev?.best.score).map((t, i) => <li key={i} className="text-[14px] leading-snug">{t}</li>)}</ul>
              </div>
            )}
            <button onClick={() => { setRun((r) => r + 1); setStage("run"); }} className="mt-6 w-full rounded-2xl bw-grad py-4 text-base font-medium">Jeszcze raz</button>
            <button onClick={onClose} className="mt-2 w-full py-3 text-sm text-muted">Wróć do IQ</button>
          </div>
        )}
      </div>
    </Overlay>
  );
}

const arena = "relative w-full select-none overflow-hidden rounded-2xl bg-canvas touch-none";

function useCountdown(sec: number, onEnd: () => void) {
  const [left, setLeft] = useState(sec);
  const end = useRef(onEnd); end.current = onEnd;
  useEffect(() => {
    const t0 = performance.now();
    const id = setInterval(() => { const l = sec - (performance.now() - t0) / 1000; if (l <= 0) { clearInterval(id); setLeft(0); end.current(); } else setLeft(l); }, 100);
    return () => clearInterval(id);
  }, [sec]);
  return left;
}

function Saccade({ onEnd }: { onEnd: (hits: number, misses: number) => void }) {
  const targets = useMemo(() => saccadeTargets(seed(), 120), []);
  const [i, setI] = useState(0);
  const hits = useRef(0), misses = useRef(0);
  const [flash, setFlash] = useState<"ok" | "miss" | null>(null);
  const flashIt = (f: "ok" | "miss") => { setFlash(f); setTimeout(() => setFlash(null), 200); };
  const left = useCountdown(45, () => onEnd(hits.current, misses.current));
  const t = targets[i]!;
  return (
    <>
      <div className="mb-2 flex justify-between text-xs text-muted tabular-nums"><span>Trafienia: {hits.current} · pomyłki: {misses.current}</span><span>{Math.ceil(left)} s</span></div>
      <div className={arena} style={{ height: "60vh", outline: flash ? `3px solid ${flash === "ok" ? "#2e9e62" : "#c8443f"}` : "none", outlineOffset: -3 }} onPointerDown={() => { misses.current += 1; flashIt("miss"); }}>
        {i === 0 && hits.current === 0 && <p className="absolute inset-x-0 top-3 text-center text-sm text-muted">Dotknij kółka, które się pojawi</p>}
        <button aria-label="Cel" onPointerDown={(e) => { e.stopPropagation(); hits.current += 1; flashIt("ok"); setI((n) => n + 1); }}
          className="absolute h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full bw-grad shadow" style={{ left: `${t.x * 100}%`, top: `${t.y * 100}%` }} />
      </div>
    </>
  );
}

const SPEED = 1.1, ROUND_S = 6;
function Pursuit({ onEnd }: { onEnd: (correct: number, n: number) => void }) {
  const rounds = useMemo(() => pursuitRounds(seed(), 6), []);
  const [r, setR] = useState(0);
  const [phase, setPhase] = useState(0);
  const [show, setShow] = useState(false);
  const [ask, setAsk] = useState(false);
  const correct = useRef(0);
  const cur = rounds[r]!;
  useEffect(() => {
    setAsk(false); setShow(false);
    const t0 = performance.now();
    const showAt = 2.2 + Math.random() * 2.2;
    let raf = 0;
    const loop = () => {
      const t = (performance.now() - t0) / 1000;
      setPhase(t * SPEED);
      setShow(t >= showAt && t < showAt + 0.4);
      if (t >= ROUND_S) { setAsk(true); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [r]);
  const [fb, setFb] = useState<string | null>(null);
  const answer = (d: number) => {
    if (fb) return;
    const ok = d === cur.digit;
    if (ok) correct.current += 1;
    setFb(ok ? "Dobrze" : `Błąd, była cyfra ${cur.digit}`);
    setTimeout(() => { setFb(null); if (r + 1 >= rounds.length) onEnd(correct.current, rounds.length); else setR(r + 1); }, 1000);
  };
  const p = figureEight(phase);
  return (
    <>
      <div className="mb-2 flex justify-between text-xs text-muted tabular-nums"><span>Runda {r + 1} z {rounds.length}</span><span>{ask ? "Jaka cyfra?" : "Patrz na kropkę"}</span></div>
      <div className={arena} style={{ height: "50vh" }}>
        {!ask && <div className="absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bw-grad text-lg font-semibold" style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}>{show ? cur.digit : ""}</div>}
      </div>
      {!ask && <p className="mt-3 text-sm text-muted">Śledź kropkę samymi oczami. W pewnej chwili mignie w niej cyfra: zapamiętaj ją.</p>}
      {fb && <p className="mt-3 text-center text-[17px] font-semibold" style={{ color: fb === "Dobrze" ? "#2e9e62" : "#c8443f" }}>{fb}</p>}
      {ask && <div className="mt-4 grid grid-cols-4 gap-2">{cur.options.map((d) => <button key={d} onClick={() => answer(d)} className="rounded-2xl bg-canvas py-4 text-xl font-semibold active:scale-95">{d}</button>)}</div>}
    </>
  );
}

function Reaction({ onEnd }: { onEnd: (r: ReturnType<typeof scoreReaction>) => void }) {
  const plan = useMemo(() => reactionPlan(seed(), 24), []);
  const [i, setI] = useState(0);
  const [lit, setLit] = useState<null | boolean>(null);
  const t0 = useRef(0);
  const tap = useRef<number | null>(null);
  const log = useRef<Array<{ go: boolean; tapMs: number | null }>>([]);
  const [fb, setFb] = useState<{ t: string; ok: boolean } | null>(null);
  useEffect(() => {
    if (i >= plan.length) { onEnd(scoreReaction(log.current)); return; }
    const tr = plan[i]!;
    tap.current = null; setLit(null); setFb(null);
    const a = setTimeout(() => { t0.current = performance.now(); setLit(tr.go); }, tr.delayMs);
    const f = setTimeout(() => {
      const m = tap.current;
      setFb(tr.go ? (m === null ? { t: "Za wolno", ok: false } : { t: `${m} ms`, ok: true }) : (m === null ? { t: "Dobrze, wstrzymałeś się", ok: true } : { t: "Nie dotykaj przy czerwonym", ok: false }));
    }, tr.delayMs + (tr.go ? 900 : 800));
    const b = setTimeout(() => { log.current.push({ go: tr.go, tapMs: tap.current }); setI((n) => n + 1); }, tr.delayMs + (tr.go ? 1000 : 900) + 600);
    return () => { clearTimeout(a); clearTimeout(b); clearTimeout(f); };
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <div className="mb-2 flex justify-between text-xs text-muted tabular-nums"><span>{Math.min(i + 1, plan.length)} z {plan.length}</span><span>zielone: dotknij · czerwone: nie</span></div>
      <button className={`${arena} flex items-center justify-center`} style={{ height: "55vh" }}
        onPointerDown={() => { if (lit !== null && tap.current === null) tap.current = Math.round(performance.now() - t0.current); else if (lit === null) setFb({ t: "Za wcześnie, czekaj na kolor", ok: false }); }}>
        <span className="flex h-40 w-40 items-center justify-center rounded-full text-center text-sm font-semibold text-white transition-colors duration-75" style={{ background: lit === null ? "#c9ced6" : lit ? "#2e9e62" : "#c8443f" }}>{lit === null ? "Czekaj…" : lit ? "DOTKNIJ" : "NIE DOTYKAJ"}</span>
        <span className="absolute inset-x-0 bottom-4 text-center text-[17px] font-semibold" style={{ color: fb?.ok ? "#2e9e62" : "#c8443f" }}>{fb?.t ?? ""}</span>
      </button>
    </>
  );
}

function Memory({ onEnd }: { onEnd: (correct: number, n: number) => void }) {
  const N = 5;
  const [n, setN] = useState(0);
  const [q, setQ] = useState<QuizQuestion>(() => nextQuestion(seed()));
  const [hidden, setHidden] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const correct = useRef(0);
  useEffect(() => { setHidden(false); const t = setTimeout(() => setHidden(true), 1500); return () => clearTimeout(t); }, [q]);
  const pick = (id: string) => { if (picked || !hidden) return; setPicked(id); if (q.safe.includes(id)) correct.current += 1; };
  const next = () => { if (n + 1 >= N) { onEnd(correct.current, N); return; } setN(n + 1); setPicked(null); setQ(nextQuestion(seed(), undefined, q.situation)); };
  return (
    <>
      <div className="mb-2 flex justify-between text-xs text-muted"><span>Pytanie {n + 1} z {N}</span><span>{hidden ? "Rywale zniknęli" : "Zapamiętaj układ"}</span></div>
      <Board world={q.world} rated={q.rated} best={q.best} reveal={!!picked} onPick={pick} picked={picked} hideRivals={hidden && !picked} />
      <p className="mt-2 text-sm text-muted">{hidden ? (picked ? (q.safe.includes(picked) ? "Dobrze: to podanie było bezpieczne." : "To podanie było przecięte. Zielone linie pokazują bezpieczne opcje.") : "Dotknij kolegi, do którego podanie było bezpieczne.") : q.prompt}</p>
      {picked && <button onClick={next} className="mt-4 w-full rounded-2xl bw-grad py-4 text-base font-medium">{n + 1 >= N ? "Zobacz wynik" : "Dalej"}</button>}
    </>
  );
}

function Schulte({ onEnd }: { onEnd: (sec: number, errors: number) => void }) {
  const grid = useMemo(() => schulteGrid(seed(), 5), []);
  const [next, setNext] = useState(1);
  const [bad, setBad] = useState<number | null>(null);
  const errors = useRef(0);
  const t0 = useRef(performance.now());
  const [el, setEl] = useState(0);
  useEffect(() => { const id = setInterval(() => setEl((performance.now() - t0.current) / 1000), 100); return () => clearInterval(id); }, []);
  const tap = (v: number) => {
    if (v === next) { if (v === 25) { onEnd(Math.round((performance.now() - t0.current) / 100) / 10, errors.current); return; } setNext(v + 1); }
    else { errors.current += 1; setBad(v); setTimeout(() => setBad(null), 250); }
  };
  return (
    <>
      <div className="mb-2 flex justify-between text-xs text-muted tabular-nums"><span>Szukaj: {next}</span><span>{el.toFixed(1)} s</span></div>
      <div className="grid grid-cols-5 gap-1.5">
        {grid.map((v) => <button key={v} onClick={() => tap(v)} className={`aspect-square rounded-xl text-xl font-semibold tabular-nums ${v < next ? "bg-hairline text-muted" : bad === v ? "bg-[#c8443f] text-white" : "bg-canvas"}`}>{v}</button>)}
      </div>
    </>
  );
}
