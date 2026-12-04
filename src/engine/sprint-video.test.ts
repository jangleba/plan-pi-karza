import { describe, expect, it } from "vitest";
import { analyzeSprint, crossingTime, detectContacts, fillAndSmooth, hipCenter, metersAt, type SkelFrame } from "./sprint-video";

/** Syntetyczny biegacz: 100 px = 1 m, kamera nieruchoma, stopy stoją w miejscu przez kontakt i przesuwają się w fazie wymachu. */
function simulate(opts: { fps: number; v: number; stepHz: number; contactMs: number; durationS: number; x0?: number; dropEvery?: number }) {
  const { fps, v, stepHz, contactMs, durationS, x0 = 100, dropEvery } = opts;
  const frames: Array<SkelFrame | null> = [];
  const cycle = 2 / stepHz; // okres jednej nogi
  const contactT = contactMs / 1000;
  const stride = v * cycle; // przemieszczenie biegacza (i stopy w fazie wymachu) na okres
  const footWorld = (phase: number, base: number): { x: number; y: number } => {
    // faza 0..cycle: 0..contactT – stopa stoi (x = base), potem wymach do base + 2*stride z łukiem
    const t = phase % cycle;
    const k = Math.floor(phase / cycle);
    if (t < contactT) return { x: base + k * stride, y: 0 };
    const u = (t - contactT) / (cycle - contactT);
    return { x: base + k * stride + u * stride, y: 0.25 * Math.sin(Math.PI * u) };
  };
  const n = Math.floor(durationS * fps);
  for (let i = 0; i < n; i++) {
    if (dropEvery && i % dropEvery === 0) { frames.push(null); continue; }
    const t = i / fps;
    const hipXm = x0 / 100 + v * t;
    // kontakt: stopa w świecie stoi; zerujemy dryf, żeby kontakt był punktem stałym (bazowy x dobrany względem biegacza)
    const L = footWorld(t, x0 / 100 + 0.2), R = footWorld(t + cycle / 2, x0 / 100 + 0.2 - stride / 2);
    const px = (xm: number, ym: number): [number, number, number] => [xm * 100, 600 - ym * 100, 1];
    const pts: SkelFrame["pts"] = {
      11: px(hipXm, 1.45), 12: px(hipXm, 1.45), 23: px(hipXm, 0.95), 24: px(hipXm, 0.95),
      27: px(L.x, L.y + 0.08), 29: px(L.x - 0.05, L.y + 0.02), 31: px(L.x + 0.1, L.y + 0.02),
      28: px(R.x, R.y + 0.08), 30: px(R.x - 0.05, R.y + 0.02), 32: px(R.x + 0.1, R.y + 0.02),
    };
    frames.push({ pts });
  }
  return frames;
}
const gates = [{ m: 0, x: 100 }, { m: 10, x: 1100 }, { m: 20, x: 2100 }, { m: 30, x: 3100 }];

describe("analiza sprintu z nagrania (dane syntetyczne)", () => {
  it("metersAt i crossingTime: skala z bramek i interpolacja wewnątrz klatki", () => {
    expect(metersAt(600, gates)).toBeCloseTo(5, 5);
    expect(metersAt(2600, gates)).toBeCloseTo(25, 5);
    expect(crossingTime([0, 10, 20], 10, 15)).toBeCloseTo(0.15, 5);
    expect(crossingTime([0, null, 20], 10, 15)).toBeNull();
    expect(fillAndSmooth([1, null, 3], 4, 0)).toEqual([1, 2, 3]);
  });
  it("splity i prędkość: czasy z dokładnością do klatki, prędkość segmentów i szczytowa zbliżone do zadanej", () => {
    const fps = 120, v = 8;
    const frames = simulate({ fps, v, stepHz: 4.4, contactMs: 110, durationS: 4.2 });
    const a = analyzeSprint(frames, fps, { startFrame: 0, gates });
    for (const s of a.splits) expect(Math.abs(s.t - s.m / v)).toBeLessThan(1.5 / fps);
    expect(a.splits.map((s) => s.m)).toEqual([10, 20, 30]);
    expect(a.segments.every((s) => Math.abs(s.speed - v) < 0.2)).toBe(true);
    expect(a.vMax!.speed).toBeGreaterThan(v - 0.3);
    expect(a.vMax!.speed).toBeLessThan(v + 0.3);
  });
  it("kontakty stóp: czas kontaktu ±1 klatka, naprzemienne nogi, długość kroku ≈ v / częstotliwość", () => {
    const fps = 120, v = 8, hz = 4.4, gct = 110;
    const frames = simulate({ fps, v, stepHz: hz, contactMs: gct, durationS: 4.2 });
    const a = analyzeSprint(frames, fps, { startFrame: 0, gates });
    expect(a.contacts.length).toBeGreaterThan(10);
    const med = [...a.contacts.map((c) => c.gctMs)].sort((x, y) => x - y)[Math.floor(a.contacts.length / 2)]!;
    expect(Math.abs(med - gct)).toBeLessThanOrEqual(2000 / fps);
    expect(a.contacts.some((c) => c.foot === "L") && a.contacts.some((c) => c.foot === "R")).toBe(true);
    expect(a.summary.stepLengthM!).toBeGreaterThan(v / hz - 0.35);
    expect(a.summary.stepLengthM!).toBeLessThan(v / hz + 0.35);
    expect(a.summary.stepsPerS!).toBeGreaterThan(hz - 0.8);
    expect(a.summary.stepsPerS!).toBeLessThan(hz + 0.8);
  });
  it("braki wykrycia sylwetki obniżają pewność, a brak bramek daje ostrzeżenie zamiast liczb", () => {
    const fps = 60;
    const a = analyzeSprint(simulate({ fps, v: 7, stepHz: 4.2, contactMs: 120, durationS: 3, dropEvery: 2 }), fps, { startFrame: 0, gates });
    expect(a.quality.coverage).toBeLessThan(0.6);
    expect(a.quality.warnings.some((w) => /widoczna tylko w części/.test(w))).toBe(true);
    expect(a.quality.warnings.some((w) => /±17 ms/.test(w))).toBe(true);
    const none = analyzeSprint(simulate({ fps: 120, v: 8, stepHz: 4.4, contactMs: 110, durationS: 3 }), 120, { startFrame: 0, gates: [] });
    expect(none.vMax).toBeNull();
    expect(none.quality.warnings.some((w) => /bramki/.test(w))).toBe(true);
  });
  it("środek bioder i detekcja bez ruchu: stojąca postać nie daje kontaktów lotu ani prędkości", () => {
    const f: SkelFrame = { pts: { 23: [100, 400, 1], 24: [100, 400, 1], 27: [100, 580, 1], 28: [110, 580, 1] } };
    expect(hipCenter(f)).toEqual([100, 400]);
    expect(hipCenter(null)).toBeNull();
    expect(detectContacts([f, f, f], 60, "L", [100, 100, 100]).length).toBeLessThanOrEqual(1);
  });
});
