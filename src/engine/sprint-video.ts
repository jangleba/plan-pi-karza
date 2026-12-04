/**
 * Analiza sprintu z nagrania (kamera na statywie, prostopadle do toru): splity z przekroczenia bramek, prędkość, kontakty stóp,
 * długość i częstotliwość kroków. To OSZACOWANIE z wideo: rozdzielczość czasu to jedna klatka (przy 60 kl./s ±17 ms), skala zależy od
 * kalibracji bramek, a algorytm nie jest walidowany względem fotokomórek ani płyty siłowej.
 */
export type Vec2 = [number, number];
/** Punkty sylwetki w pikselach filmu: indeks MediaPipe → [x, y, widoczność]. */
export interface SkelFrame { pts: Record<number, [number, number, number]> }

export const L = { nose: 0, shL: 11, shR: 12, elL: 13, elR: 14, wrL: 15, wrR: 16, hipL: 23, hipR: 24, knL: 25, knR: 26, anL: 27, anR: 28, heL: 29, heR: 30, toL: 31, toR: 32 } as const;
export const BONES: Array<[number, number]> = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [27, 29], [29, 31], [27, 31], [24, 26], [26, 28], [28, 30], [30, 32], [28, 32],
];
export const TRACKED = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32];

export interface Gate { m: number; x: number }
export interface SprintCalibration { startFrame: number; gates: Gate[] }

export interface Contact { foot: "L" | "R"; start: number; end: number; gctMs: number; x: number; m: number }
export interface Step { foot: "L" | "R"; gctMs: number; flightMs: number | null; lengthM: number | null; startFrame: number }
export interface SprintAnalysis {
  /** Czasy od klatki startu do przekroczenia bramki (m > 0), z interpolacją między klatkami. */
  splits: Array<{ m: number; t: number }>;
  segments: Array<{ from: number; to: number; speed: number }>;
  vMax: { speed: number; atM: number } | null;
  contacts: Contact[];
  steps: Step[];
  summary: { gctMs: number | null; flightMs: number | null; stepLengthM: number | null; stepsPerS: number | null };
  quality: { fps: number; frameMs: number; coverage: number; warnings: string[] };
}

const vis = (p?: [number, number, number]) => !!p && p[2] > 0.5;

/** Środek bioder (px); w razie braku – środek barków. */
export function hipCenter(f: SkelFrame | null): Vec2 | null {
  if (!f) return null;
  const a = [f.pts[23], f.pts[24]].filter(vis);
  if (a.length) return [a.reduce((s, p) => s + p![0], 0) / a.length, a.reduce((s, p) => s + p![1], 0) / a.length];
  const b = [f.pts[11], f.pts[12]].filter(vis);
  return b.length ? [b.reduce((s, p) => s + p![0], 0) / b.length, b.reduce((s, p) => s + p![1], 0) / b.length] : null;
}

/** Uzupełnia krótkie luki (do `maxGap` klatek) liniowo i wygładza średnią ruchomą. */
export function fillAndSmooth(xs: Array<number | null>, maxGap = 4, win = 1): Array<number | null> {
  const out = [...xs];
  let i = 0;
  while (i < out.length) {
    if (out[i] !== null) { i++; continue; }
    let j = i;
    while (j < out.length && out[j] === null) j++;
    if (i > 0 && j < out.length && j - i <= maxGap) {
      const a = out[i - 1]!, b = out[j]!;
      for (let k = i; k < j; k++) out[k] = a + ((b - a) * (k - i + 1)) / (j - i + 1);
    }
    i = j;
  }
  if (win <= 0) return out;
  return out.map((_, k) => {
    let s = 0, n = 0;
    for (let d = -win; d <= win; d++) { const v = out[k + d]; if (v !== null && v !== undefined) { s += v; n++; } }
    return n ? s / n : null;
  });
}

/** Metry od zerowej bramki dla pozycji x (px): interpolacja między bramkami, poza nimi – ekstrapolacja z najbliższego odcinka. */
export function metersAt(x: number, gates: Gate[]): number {
  const g = [...gates].sort((a, b) => a.m - b.m);
  if (g.length < 2) return 0;
  let a = g[0]!, b = g[1]!;
  for (let i = 0; i < g.length - 1; i++) {
    a = g[i]!; b = g[i + 1]!;
    const lo = Math.min(a.x, b.x), hi = Math.max(a.x, b.x);
    if (x >= lo && x <= hi) break;
    if (i === g.length - 2) break;
    // przed pierwszą lub po kolejnej bramce: kontynuujemy do ostatniego odcinka
  }
  if (x < Math.min(g[0]!.x, g[g.length - 1]!.x) && g[0]!.x < g[g.length - 1]!.x) { a = g[0]!; b = g[1]!; }
  return a.m + ((x - a.x) * (b.m - a.m)) / (b.x - a.x || 1e-9);
}

/** Czas (s) przekroczenia pionowej linii x przez serię pozycji; interpolacja liniowa wewnątrz klatki. */
export function crossingTime(xs: Array<number | null>, fps: number, gateX: number): number | null {
  for (let i = 1; i < xs.length; i++) {
    const a = xs[i - 1], b = xs[i];
    if (a === null || a === undefined || b === null || b === undefined) continue;
    if ((a - gateX) * (b - gateX) <= 0 && a !== b) return (i - 1 + (gateX - a) / (b - a)) / fps;
  }
  return null;
}

interface FootSig { y: Array<number | null>; x: Array<number | null> }
function footSignal(frames: Array<SkelFrame | null>, ids: [number, number, number]): FootSig {
  const y: Array<number | null> = [], x: Array<number | null> = [];
  for (const f of frames) {
    const p = f ? ids.map((k) => f.pts[k]).filter(vis) : [];
    if (!f || !p.length) { y.push(null); x.push(null); continue; }
    y.push(Math.max(...p.map((q) => q![1])));
    x.push(p.reduce((s, q) => s + q![0], 0) / p.length);
  }
  return { y: fillAndSmooth(y, 3, 0), x: fillAndSmooth(x, 3, 0) };
}

/** Kontakty jednej stopy: stopa nisko względem własnego zakresu i prawie nieruchoma względem podłoża (kamera stoi). */
export function detectContacts(frames: Array<SkelFrame | null>, fps: number, foot: "L" | "R", hipX: Array<number | null>): Array<{ start: number; end: number }> {
  const sig = footSignal(frames, foot === "L" ? [27, 29, 31] : [28, 30, 32]);
  const n = frames.length;
  const speedPx = (i: number): number | null => {
    const a = sig.x[i - 1], b = sig.x[i + 1];
    return a === null || a === undefined || b === null || b === undefined ? null : (Math.abs(b - a) * fps) / 2;
  };
  const hipSpeed = (i: number): number | null => {
    const a = hipX[Math.max(0, i - 3)], b = hipX[Math.min(n - 1, i + 3)];
    return a === null || a === undefined || b === null || b === undefined ? null : (Math.abs(b - a) * fps) / (Math.min(n - 1, i + 3) - Math.max(0, i - 3));
  };
  const win = Math.max(6, Math.round(fps * 0.5));
  const flag: boolean[] = new Array(n).fill(false);
  for (let i = 1; i < n - 1; i++) {
    const y = sig.y[i];
    const v = speedPx(i), vh = hipSpeed(i);
    if (y === null || y === undefined || v === null || vh === null) continue;
    let lo = Infinity, hi = -Infinity;
    for (let k = Math.max(0, i - win); k <= Math.min(n - 1, i + win); k++) { const q = sig.y[k]; if (q !== null && q !== undefined) { lo = Math.min(lo, q); hi = Math.max(hi, q); } }
    const low = hi - lo > 1e-6 && y >= lo + 0.72 * (hi - lo);
    flag[i] = low && v < 0.4 * vh + 8;
  }
  // pojedyncze luki (1 klatka) zasklepiamy, krótsze niż 2 klatki odrzucamy
  for (let i = 1; i < n - 1; i++) if (!flag[i] && flag[i - 1] && flag[i + 1]) flag[i] = true;
  const out: Array<{ start: number; end: number }> = [];
  let s = -1;
  for (let i = 0; i <= n; i++) {
    if (i < n && flag[i]) { if (s < 0) s = i; }
    else if (s >= 0) { if (i - s >= 2) out.push({ start: s, end: i - 1 }); s = -1; }
  }
  return out;
}

export function analyzeSprint(frames: Array<SkelFrame | null>, fps: number, calib: SprintCalibration, offset = 0): SprintAnalysis {
  const warnings: string[] = [];
  const gates = [...calib.gates].sort((a, b) => a.m - b.m);
  const hip = frames.map((f) => hipCenter(f)?.[0] ?? null);
  const hipS = fillAndSmooth(hip, 4, 1);
  const detected = frames.filter((f) => hipCenter(f) !== null).length;
  const coverage = frames.length ? detected / frames.length : 0;
  if (coverage < 0.8) warnings.push("Sylwetka była widoczna tylko w części klatek – wynik może być niedokładny.");
  const startT = (calib.startFrame - offset) / fps;

  const splits: SprintAnalysis["splits"] = [];
  for (const g of gates) {
    if (g.m <= 0) continue;
    const t = crossingTime(hipS, fps, g.x);
    if (t !== null) splits.push({ m: g.m, t: Math.round((t - startT) * 1000) / 1000 });
  }
  const crossAll = gates.map((g) => ({ m: g.m, t: crossingTime(hipS, fps, g.x) }));
  const segments: SprintAnalysis["segments"] = [];
  for (let i = 0; i < crossAll.length - 1; i++) {
    const a = crossAll[i]!, b = crossAll[i + 1]!;
    if (a.t !== null && b.t !== null && b.t > a.t) segments.push({ from: a.m, to: b.m, speed: (b.m - a.m) / (b.t - a.t) });
  }

  // prędkość szczytowa: najszybsze ~0,15 s w skalibrowanym zakresie
  let vMax: SprintAnalysis["vMax"] = null;
  if (gates.length >= 2) {
    const h = Math.max(2, Math.round(fps * 0.075));
    const mLo = gates[0]!.m, mHi = gates[gates.length - 1]!.m;
    for (let i = h; i < hipS.length - h; i++) {
      const a = hipS[i - h], b = hipS[i + h];
      if (a === null || a === undefined || b === null || b === undefined) continue;
      const ma = metersAt(a, gates), mb = metersAt(b, gates), mid = (ma + mb) / 2;
      if (mid < mLo || mid > mHi) continue;
      const v = ((mb - ma) * fps) / (2 * h);
      if (v > 0 && (!vMax || v > vMax.speed)) vMax = { speed: v, atM: mid };
    }
  }

  const contacts: Contact[] = [];
  const raw: Contact[] = [];
  for (const foot of ["L", "R"] as const) {
    const sig = footSignal(frames, foot === "L" ? [27, 29, 31] : [28, 30, 32]);
    for (const c of detectContacts(frames, fps, foot, hipS)) {
      const xs = sig.x.slice(c.start, c.end + 1).filter((v): v is number => v !== null);
      if (!xs.length) continue;
      const x = xs.reduce((a, b) => a + b, 0) / xs.length;
      raw.push({ foot, start: c.start, end: c.end, gctMs: Math.round(((c.end - c.start + 1) / fps) * 1000), x, m: metersAt(x, gates) });
    }
  }
  raw.sort((a, b) => a.start - b.start);
  const mLo = gates[0]?.m ?? 0, mHi = gates[gates.length - 1]?.m ?? 0;
  for (const c of raw) if (gates.length < 2 || (c.m >= mLo - 1 && c.m <= mHi + 1)) contacts.push(c);

  const steps: Step[] = [];
  for (let i = 0; i < contacts.length; i++) {
    const c = contacts[i]!, nx = contacts[i + 1];
    const alt = nx && nx.foot !== c.foot;
    steps.push({
      foot: c.foot, gctMs: c.gctMs, startFrame: c.start + offset,
      flightMs: alt ? Math.max(0, Math.round(((nx!.start - c.end - 1) / fps) * 1000)) : null,
      lengthM: alt ? Math.round((nx!.m - c.m) * 100) / 100 : null,
    });
  }
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  const good = steps.filter((s) => s.lengthM !== null && s.lengthM > 0.2 && s.lengthM < 3.5);
  const span = contacts.length >= 2 ? (contacts[contacts.length - 1]!.start - contacts[0]!.start) / fps : 0;
  const summary = {
    gctMs: avg(contacts.map((c) => c.gctMs)),
    flightMs: avg(steps.map((s) => s.flightMs).filter((v): v is number => v !== null)),
    stepLengthM: avg(good.map((s) => s.lengthM!)),
    stepsPerS: span > 0 ? (contacts.length - 1) / span : null,
  };
  if (fps < 100) warnings.push(`Przy ${fps} kl./s czas kontaktu ma rozdzielczość ok. ±${Math.round(1000 / fps)} ms – traktuj go orientacyjnie. Do kontaktów lepsze jest 120–240 kl./s.`);
  if (gates.length < 2) warnings.push("Zaznacz co najmniej dwie bramki, żeby policzyć prędkość i długość kroku.");
  return { splits, segments, vMax, contacts, steps, summary, quality: { fps, frameMs: 1000 / fps, coverage, warnings } };
}
