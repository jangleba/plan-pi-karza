import { Overlay } from "./Overlay";
import { useEffect, useMemo, useRef, useState } from "react";
import { analyzeSprint, BONES, estimateFps, frameMs, snapFps, localISO, type SprintAnalysis, type SkelFrame } from "./engine";
import { VideoMeasure, type VideoResult } from "./VideoMeasure";
import { skeletonTrack } from "./lib/pose";
import { saveSprintRecord } from "./lib/sprintStore";

const FPS_OPTIONS = [30, 60, 120, 240];
const GATE_CHOICES = [0, 5, 10, 20, 30];
const fmt = (n: number | null, d = 2) => (n === null ? "–" : n.toFixed(d).replace(".", ","));

type Stage = "setup" | "analyzing" | "result" | "failed";

/**
 * Analiza sprintu z nagrania (kamera na statywie, prostopadle do toru): zaznacz start i linie stożków, a aplikacja policzy splity, prędkość,
 * kontakty stóp i długość kroku oraz pokaże szkielet na odtworzeniu. Wideo zostaje w telefonie. To oszacowanie, nie pomiar walidowany.
 */
export function SprintAnalyzer({ src, srcFps, onResult, onClose, onManual }: {
  src: string; srcFps?: number;
  onResult: (r: { splits: number[] }) => void; onClose: () => void; onManual?: () => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [fps, setFps] = useState(srcFps && srcFps > 0 ? srcFps : 60);
  const [frame, setFrame] = useState(0);
  const [startFrame, setStartFrame] = useState<number | null>(null);
  const [gates, setGates] = useState<Record<number, number | undefined>>({});
  const [active, setActive] = useState<number>(0);
  const [stage, setStage] = useState<Stage>("setup");
  const [progress, setProgress] = useState(0);
  const [note, setNote] = useState("");
  const [data, setData] = useState<{ frames: Array<SkelFrame | null>; width: number; height: number; from: number; analysis: SprintAnalysis } | null>(null);
  const [showSkeleton, setShowSkeleton] = useState(true);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  const seekFrame = (n: number) => { const v = ref.current; if (!v) return; const f = Math.max(0, n); v.currentTime = (f + 0.5) / fps; setFrame(f); };
  const sync = () => { const v = ref.current; if (v) setFrame(Math.floor(v.currentTime * fps)); };
  const detectFps = () => {
    const v = ref.current as (HTMLVideoElement & { requestVideoFrameCallback?: (cb: (now: number, meta: { mediaTime: number }) => void) => number }) | null;
    if (!v || !v.requestVideoFrameCallback) { setNote("Ta przeglądarka nie podaje klatek – wybierz fps ręcznie."); return; }
    const times: number[] = [];
    const cb = (_n: number, meta: { mediaTime: number }) => {
      times.push(meta.mediaTime);
      if (times.length < 14) v.requestVideoFrameCallback!(cb);
      else { v.pause(); v.playbackRate = 1; const est = estimateFps(times); if (est) { const s = snapFps(est); setFps(s); setNote(`Wykryto ok. ${s} klatek/s.`); } else setNote("Nie udało się wykryć – wybierz fps ręcznie."); }
    };
    v.currentTime = 0; v.playbackRate = 0.1; v.requestVideoFrameCallback(cb); void v.play();
  };

  const tapVideo = (e: React.MouseEvent) => {
    const v = ref.current; if (!v || stage !== "setup") return;
    const r = v.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * v.videoWidth;
    setGates({ ...gates, [active]: Math.round(x) });
    const next = GATE_CHOICES.find((m) => m > active && gates[m] === undefined);
    if (next !== undefined) setActive(next);
  };

  const ready = startFrame !== null && gates[0] !== undefined && Object.keys(gates).filter((k) => Number(k) > 0 && gates[Number(k)] !== undefined).length >= 1;

  const run = async () => {
    if (startFrame === null) return;
    setStage("analyzing"); setProgress(0);
    try {
      const from = Math.max(0, startFrame - Math.round(fps * 0.3));
      const r = await skeletonTrack(src, fps, { from, to: from + Math.round(fps * 9) }, setProgress);
      const calib = { startFrame, gates: Object.entries(gates).filter(([, x]) => x !== undefined).map(([m, x]) => ({ m: Number(m), x: x! })) };
      const analysis = analyzeSprint(r.frames, fps, calib, r.from);
      setData({ frames: r.frames, width: r.width, height: r.height, from: r.from, analysis });
      setStage("result");
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Analiza niedostępna.");
      setStage("failed");
    }
  };

  // nakładka: szkielet, linie bramek i kontakty stóp
  useEffect(() => {
    const c = canvas.current, v = ref.current;
    if (!c || !v) return;
    const W = v.videoWidth || 1, H = v.videoHeight || 1;
    c.width = size.w || v.clientWidth || W; c.height = size.h || v.clientHeight || H;
    const g = c.getContext("2d"); if (!g) return;
    g.clearRect(0, 0, c.width, c.height);
    const sx = c.width / W, sy = c.height / H;
    g.lineWidth = Math.max(1.5, c.width / 300);
    g.strokeStyle = "rgba(255,255,255,0.7)"; g.setLineDash([6, 6]);
    for (const [m, x] of Object.entries(gates)) {
      if (x === undefined) continue;
      g.beginPath(); g.moveTo(x * sx, 0); g.lineTo(x * sx, c.height); g.stroke();
      g.setLineDash([]); g.fillStyle = "#fff"; g.font = `${Math.max(11, c.width / 40)}px sans-serif`; g.fillText(`${m} m`, x * sx + 4, 16); g.setLineDash([6, 6]);
    }
    g.setLineDash([]);
    if (stage !== "result" || !data) return;
    const idx = frame - data.from;
    const f = data.frames[idx];
    if (showSkeleton && f) {
      g.strokeStyle = "#35e0a1";
      for (const [a, b] of BONES) { const p = f.pts[a], q = f.pts[b]; if (p && q && p[2] > 0.4 && q[2] > 0.4) { g.beginPath(); g.moveTo(p[0] * sx, p[1] * sy); g.lineTo(q[0] * sx, q[1] * sy); g.stroke(); } }
      g.fillStyle = "#35e0a1";
      for (const k of Object.keys(f.pts)) { const p = f.pts[Number(k)]!; if (p[2] > 0.4) { g.beginPath(); g.arc(p[0] * sx, p[1] * sy, Math.max(2, c.width / 220), 0, 7); g.fill(); } }
    }
    // kontakty: kropka pod stopą w trakcie kontaktu i etykieta z czasem przez chwilę po nim
    for (const ct of data.analysis.contacts) {
      const s = ct.start + data.from, e = ct.end + data.from;
      const pf = data.frames[idx];
      const ids = ct.foot === "L" ? [29, 31] : [30, 32];
      const pts = pf ? ids.map((k) => pf.pts[k]).filter(Boolean) : [];
      if (!pts.length) continue;
      const px = pts.reduce((a, p) => a + p![0], 0) / pts.length, py = Math.max(...pts.map((p) => p![1]));
      if (frame >= s && frame <= e) { g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(px * sx, py * sy, Math.max(4, c.width / 120), 0, 7); g.fill(); }
      if (frame >= s && frame <= e + Math.round(fps * 0.35)) {
        g.fillStyle = "rgba(0,0,0,0.65)"; const label = `${ct.foot} ${ct.gctMs} ms`; g.font = `bold ${Math.max(12, c.width / 36)}px sans-serif`;
        const w = g.measureText(label).width + 12; g.fillRect(px * sx - w / 2, py * sy + 8, w, Math.max(18, c.width / 30)); g.fillStyle = "#fff"; g.fillText(label, px * sx - w / 2 + 6, py * sy + 8 + Math.max(14, c.width / 40));
      }
    }
  }, [frame, gates, stage, data, showSkeleton, size, fps]);

  useEffect(() => {
    const v = ref.current; if (!v) return;
    const ro = new ResizeObserver(() => setSize({ w: v.clientWidth, h: v.clientHeight }));
    ro.observe(v);
    return () => ro.disconnect();
  }, []);

  // odtwarzanie wolne (0,25×) z płynną nakładką
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const v = ref.current; if (!v) return;
    let raf = 0;
    v.playbackRate = 0.25; void v.play();
    const tick = () => { setFrame(Math.floor(v.currentTime * fps)); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); v.pause(); };
  }, [playing, fps]);

  const a = data?.analysis ?? null;
  const approve = () => {
    if (!a) return;
    saveSprintRecord(a, localISO());
    onResult({ splits: [10, 20, 30].map((m) => a.splits.find((s) => s.m === m)?.t) as number[] });
    onClose();
  };
  const btn = "flex-1 rounded-xl bg-canvas py-2 text-sm";
  const stepsShown = useMemo(() => (a ? a.steps.slice(0, 40) : []), [a]);

  return (
    <Overlay>
      <div className="bw-sheet fixed inset-0 z-50 flex flex-col overflow-y-auto bg-card p-4 pb-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Analiza sprintu</h2>
          <button onClick={onClose} className="text-sm text-muted">Zamknij</button>
        </div>
        <div className="relative">
          <video ref={ref} src={src} playsInline muted onTimeUpdate={sync} onLoadedMetadata={() => seekFrame(0)} className="w-full rounded-2xl bg-black" />
          <canvas ref={canvas} onClick={tapVideo} className="absolute inset-0 h-full w-full rounded-2xl" style={{ touchAction: "manipulation" }} aria-label="Nakładka z szkieletem i bramkami" />
        </div>

        {stage === "setup" && (
          <>
            <div className="mt-3 flex items-center gap-2 text-sm">
              <span className="text-muted">Klatki/s</span>
              {FPS_OPTIONS.map((f) => <button key={f} onClick={() => setFps(f)} className={`rounded-lg px-2.5 py-1 ${fps === f ? "bw-sel" : "bg-canvas"}`}>{f}</button>)}
              <button onClick={detectFps} className="ml-auto text-xs text-muted underline">Wykryj</button>
            </div>
            <p className="mt-1 text-xs text-muted">Klatka {frame} · jedna klatka ≈ {frameMs(fps).toFixed(1)} ms{note ? ` · ${note}` : ""}</p>
            <div className="mt-2 flex gap-2">
              <button className={btn} onClick={() => seekFrame(frame - 10)}>−10</button>
              <button className={btn} onClick={() => seekFrame(frame - 1)}>−1</button>
              <button className={btn} onClick={() => seekFrame(frame + 1)}>+1</button>
              <button className={btn} onClick={() => seekFrame(frame + 10)}>+10</button>
            </div>
            <div className="mt-3 rounded-2xl bg-canvas p-3 text-sm">
              <div className="font-medium">1. Start</div>
              <p className="text-xs text-muted">Przewiń do pierwszego ruchu biegacza i zaznacz klatkę.</p>
              <button onClick={() => setStartFrame(frame)} className="mt-2 rounded-xl bw-grad px-3 py-2 text-sm font-medium">{startFrame === null ? "Zaznacz start" : `Start: klatka ${startFrame} (zmień)`}</button>
            </div>
            <div className="mt-3 rounded-2xl bg-canvas p-3 text-sm">
              <div className="font-medium">2. Linie stożków</div>
              <p className="text-xs text-muted">Wybierz odległość i dotknij filmu dokładnie na linii stożka w torze biegacza. Zacznij od 0 m (linia startu), potem 10, 20, 30 m.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {GATE_CHOICES.map((m) => (
                  <button key={m} onClick={() => setActive(m)} className={`rounded-lg px-3 py-1.5 text-sm ${active === m ? "bw-sel font-medium" : "bg-card"}`}>
                    {m} m{gates[m] !== undefined ? " ✓" : ""}
                  </button>
                ))}
              </div>
              {gates[active] !== undefined && <button onClick={() => setGates({ ...gates, [active]: undefined })} className="mt-2 text-xs text-muted underline">Usuń linię {active} m</button>}
            </div>
            <button disabled={!ready} onClick={run} className={`mt-4 w-full rounded-2xl py-4 text-base font-medium ${ready ? "bw-grad" : "bg-hairline text-muted"}`}>Analizuj sprint</button>
            {onManual && <button onClick={onManual} className="mt-2 w-full py-2 text-sm text-muted">Zaznacz klatki ręcznie</button>}
            <p className="mt-3 text-[11px] leading-snug text-muted">Kamera nieruchomo, prostopadle do toru, cała sylwetka w kadrze. Wynik to oszacowanie z nagrania, a nie pomiar fotokomórkami.</p>
          </>
        )}

        {stage === "analyzing" && (
          <div className="mt-8 flex flex-col items-center">
            <div className="mb-3 h-1.5 w-48 overflow-hidden rounded-full bg-hairline"><div className="h-full bg-accent transition-all" style={{ width: `${Math.round(progress * 100)}%` }} /></div>
            <p className="text-sm text-muted">Śledzę sylwetkę w klatkach… Film zostaje w telefonie.</p>
          </div>
        )}

        {stage === "failed" && (
          <div className="mt-6 text-center">
            <p className="text-sm text-muted">{note || "Nie udało się przeanalizować nagrania."}</p>
            <button onClick={() => setStage("setup")} className="mt-3 rounded-xl bg-canvas px-4 py-2 text-sm">Wróć</button>
            {onManual && <button onClick={onManual} className="mt-3 ml-2 rounded-xl bg-canvas px-4 py-2 text-sm">Zaznacz klatki ręcznie</button>}
          </div>
        )}

        {stage === "result" && a && data && (
          <>
            <div className="mt-3 flex items-center gap-2">
              <button onClick={() => setPlaying(!playing)} className="rounded-xl bw-grad px-4 py-2 text-sm font-medium">{playing ? "Pauza" : "Odtwórz wolno"}</button>
              <button onClick={() => { setPlaying(false); seekFrame(frame - 1); }} className={btn}>−1</button>
              <button onClick={() => { setPlaying(false); seekFrame(frame + 1); }} className={btn}>+1</button>
              <label className="ml-auto flex items-center gap-1 text-xs text-muted"><input type="checkbox" checked={showSkeleton} onChange={(e) => setShowSkeleton(e.target.checked)} />szkielet</label>
            </div>
            <span className="mt-3 inline-block rounded-full bg-canvas px-3 py-1 text-xs font-medium">Oszacowanie z nagrania, nie walidowany pomiar</span>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              {a.splits.map((s) => <div key={s.m} className="rounded-2xl border border-hairline p-2"><div className="text-[11px] text-muted">{s.m} m</div><div className="text-[18px] font-semibold tabular-nums">{fmt(s.t)} s</div></div>)}
              <div className="rounded-2xl border border-hairline p-2"><div className="text-[11px] text-muted">Prędkość szczytowa</div><div className="text-[18px] font-semibold tabular-nums">{fmt(a.vMax?.speed ?? null, 1)} m/s</div><div className="text-[10px] text-muted">{a.vMax ? `${(a.vMax.speed * 3.6).toFixed(1).replace(".", ",")} km/h` : ""}</div></div>
              <div className="rounded-2xl border border-hairline p-2"><div className="text-[11px] text-muted">Kontakt (śr.)</div><div className="text-[18px] font-semibold tabular-nums">{a.summary.gctMs ? Math.round(a.summary.gctMs) : "–"} ms</div></div>
              <div className="rounded-2xl border border-hairline p-2"><div className="text-[11px] text-muted">Lot (śr.)</div><div className="text-[18px] font-semibold tabular-nums">{a.summary.flightMs ? Math.round(a.summary.flightMs) : "–"} ms</div></div>
              <div className="rounded-2xl border border-hairline p-2"><div className="text-[11px] text-muted">Długość kroku</div><div className="text-[18px] font-semibold tabular-nums">{fmt(a.summary.stepLengthM)} m</div></div>
              <div className="rounded-2xl border border-hairline p-2"><div className="text-[11px] text-muted">Kroki / s</div><div className="text-[18px] font-semibold tabular-nums">{fmt(a.summary.stepsPerS, 1)}</div></div>
            </div>
            {a.segments.length > 0 && (
              <div className="mt-3 rounded-2xl bg-canvas p-3 text-sm">
                <div className="mb-1 text-xs text-muted">Prędkość na odcinkach</div>
                {a.segments.map((s) => <div key={s.from} className="flex justify-between tabular-nums"><span>{s.from}–{s.to} m</span><span className="font-medium">{fmt(s.speed, 1)} m/s</span></div>)}
              </div>
            )}
            {stepsShown.length > 0 && (
              <details className="mt-3 rounded-2xl bg-canvas p-3 text-sm">
                <summary className="cursor-pointer text-xs text-muted">Kroki ({a.steps.length})</summary>
                <div className="mt-2 grid grid-cols-5 gap-1 text-[11px] text-muted"><span>#</span><span>Stopa</span><span>Kontakt</span><span>Lot</span><span>Krok</span></div>
                {stepsShown.map((s, i) => <div key={i} className="grid grid-cols-5 gap-1 text-xs tabular-nums"><span>{i + 1}</span><span>{s.foot}</span><span>{s.gctMs} ms</span><span>{s.flightMs ?? "–"}</span><span>{s.lengthM !== null ? fmt(s.lengthM) : "–"}</span></div>)}
              </details>
            )}
            {a.quality.warnings.map((w) => <p key={w} className="mt-2 text-xs text-muted">{w}</p>)}
            <p className="mt-2 text-[11px] leading-snug text-muted">Dokładność: ok. ±{Math.round(a.quality.frameMs)} ms na klatkę ({a.quality.fps} kl./s); sylwetka widoczna w {Math.round(a.quality.coverage * 100)}% klatek. Skala wynika z Twoich linii stożków; błąd ustawienia kamery przenosi się na prędkość i długość kroku.</p>
            <div className="mt-4 flex flex-col gap-2">
              <button onClick={approve} className="w-full rounded-2xl bw-grad py-4 text-base font-medium">Zapisz wynik</button>
              <button onClick={() => { setStage("setup"); setData(null); setPlaying(false); }} className="w-full rounded-2xl border border-hairline bg-canvas py-3.5 text-sm">Popraw start i linie</button>
            </div>
          </>
        )}
      </div>
    </Overlay>
  );
}

/** Wejście do analizy: nagranie z kamery (src) albo wybór filmu z galerii; „ręcznie” przechodzi do zaznaczania klatek. */
export function SprintMeasure({ src, srcFps, onResult, onClose }: {
  src?: string; srcFps?: number; onResult: (r: VideoResult) => void; onClose: () => void;
}) {
  const [url, setUrl] = useState<string | null>(src ?? null);
  const [manual, setManual] = useState(false);
  const owned = useRef<string | null>(null);
  useEffect(() => () => { if (owned.current) URL.revokeObjectURL(owned.current); }, []);
  if (manual && url) return <VideoMeasure mode="sprint" src={url} srcFps={srcFps} onResult={onResult} onClose={onClose} />;
  if (!url) {
    return (
      <Overlay>
        <div className="bw-sheet fixed inset-0 z-50 flex flex-col items-center justify-center bg-card p-6 text-center">
          <h2 className="mb-2 text-lg font-semibold">Analiza sprintu</h2>
          <p className="mb-4 text-sm text-muted">Wybierz nagranie z galerii. Film nie opuszcza telefonu.</p>
          <label className="cursor-pointer rounded-2xl bw-grad px-6 py-4 text-base font-medium">
            Wybierz film
            <input type="file" accept="video/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { const u = URL.createObjectURL(f); owned.current = u; setUrl(u); } }} />
          </label>
          <button onClick={onClose} className="mt-4 text-sm text-muted">Zamknij</button>
        </div>
      </Overlay>
    );
  }
  return <SprintAnalyzer src={url} srcFps={srcFps} onResult={onResult} onClose={onClose} onManual={() => setManual(true)} />;
}
