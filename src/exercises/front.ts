import { ik, type Vec } from "./figure";

/**
 * Widok z przodu (płaszczyzna czołowa) – ta sama sylwetka z kresek co w widoku z boku, ale kolana i łokcie uginają się na boki.
 * Dla ruchów, których z boku nie widać: wypady boczne, przywodzenie, unoszenia w bok, skoki boczne.
 * Układ: x w prawo (strona prawa ekranu), y w górę od podłoża.
 */
export const FLEN = { thigh: 25, shank: 25, trunk: 36, neck: 6, head: 6.5, upper: 15, fore: 14, hipHalf: 7, shoulderHalf: 15, foot: 7 } as const;

export interface FPose {
  hip: Vec;
  /** Pochylenie tułowia w bok (stopnie), dodatnie = w prawo ekranu. */
  lean?: number;
  ankL: Vec;
  ankR: Vec;
  /** Kolana na zewnątrz (domyślnie) albo do środka. */
  kneeInL?: boolean;
  kneeInR?: boolean;
  /** Nadgarstki względem odpowiedniego barku (x w prawo, y w górę) albo bezwzględnie. */
  handL?: Vec;
  handR?: Vec;
  absL?: Vec;
  absR?: Vec;
  /** Łokcie do środka (np. ręce przy ciele); domyślnie na zewnątrz. */
  elbInL?: boolean;
  elbInR?: boolean;
}

export type FProp =
  | { t: "rect"; x: number; y: number; w: number; h: number }
  | { t: "line"; a: Vec; b: Vec }
  | { t: "dot"; at: Vec; r: number }
  | { t: "plate"; at: "wristL" | "wristR" }
  | { t: "link"; a: FJointName; b: FJointName | Vec };
export type FJointName = "wristL" | "wristR" | "kneeL" | "kneeR" | "ankleL" | "ankleR" | "hip";

export interface FrontAnim {
  view: "front";
  loop: "cycle" | "fade";
  frames: Array<[FPose, number, number?]>;
  props?: FProp[];
}

export interface FJoints {
  head: Vec; neck: Vec; shoulderL: Vec; shoulderR: Vec; shoulderC: Vec; hip: Vec; hipL: Vec; hipR: Vec;
  kneeL: Vec; kneeR: Vec; ankleL: Vec; ankleR: Vec; footL: Vec; footR: Vec;
  elbowL: Vec; wristL: Vec; elbowR: Vec; wristR: Vec;
}

const rad = (d: number) => (d * Math.PI) / 180;
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1]];

/** Dwuczłonowa kinematyka odwrotna z wyborem strony: „outward” = punkt środkowy bliżej zewnętrznej strony (dla lewej kończyny: mniejsze x). */
function limb(a: Vec, b: Vec, l1: number, l2: number, side: "L" | "R", outward: boolean): { mid: Vec; end: Vec } {
  const p = ik(a, b, l1, l2, 1), q = ik(a, b, l1, l2, -1);
  const wantSmallerX = (side === "L") === outward;
  return (p.mid[0] < q.mid[0]) === wantSmallerX ? p : q;
}

export function solveFront(p: FPose): FJoints {
  const t = rad(p.lean ?? 0);
  const up: Vec = [Math.sin(t), Math.cos(t)];
  const perp: Vec = [Math.cos(t), -Math.sin(t)];
  const hip = p.hip;
  const shoulderC = add(hip, [up[0] * FLEN.trunk, up[1] * FLEN.trunk]);
  const hipL = add(hip, [-FLEN.hipHalf, 0]), hipR = add(hip, [FLEN.hipHalf, 0]);
  const shoulderL = add(shoulderC, [-perp[0] * FLEN.shoulderHalf, -perp[1] * FLEN.shoulderHalf]);
  const shoulderR = add(shoulderC, [perp[0] * FLEN.shoulderHalf, perp[1] * FLEN.shoulderHalf]);
  const neck = add(shoulderC, [up[0] * FLEN.neck, up[1] * FLEN.neck]);
  const head = add(neck, [up[0] * FLEN.head, up[1] * FLEN.head]);
  const lL = limb(hipL, p.ankL, FLEN.thigh, FLEN.shank, "L", !p.kneeInL);
  const lR = limb(hipR, p.ankR, FLEN.thigh, FLEN.shank, "R", !p.kneeInR);
  const aL = limb(shoulderL, p.absL ?? add(shoulderL, p.handL ?? [-3, -27]), FLEN.upper, FLEN.fore, "L", !p.elbInL);
  const aR = limb(shoulderR, p.absR ?? add(shoulderR, p.handR ?? [3, -27]), FLEN.upper, FLEN.fore, "R", !p.elbInR);
  return {
    head, neck, shoulderL, shoulderR, shoulderC, hip, hipL, hipR,
    kneeL: lL.mid, kneeR: lR.mid, ankleL: lL.end, ankleR: lR.end,
    footL: add(lL.end, [-FLEN.foot, -Math.min(0, 0)]), footR: add(lR.end, [FLEN.foot, 0]),
    elbowL: aL.mid, wristL: aL.end, elbowR: aR.mid, wristR: aR.end,
  };
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerpV = (a: Vec, b: Vec, k: number): Vec => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const opt = (a: Vec | undefined, b: Vec | undefined, k: number) => (a && b ? lerpV(a, b, k) : k < 0.5 ? a : b);
export function mixFront(a: FPose, b: FPose, k: number): FPose {
  return {
    hip: lerpV(a.hip, b.hip, k), lean: lerp(a.lean ?? 0, b.lean ?? 0, k),
    ankL: lerpV(a.ankL, b.ankL, k), ankR: lerpV(a.ankR, b.ankR, k), kneeInL: a.kneeInL, kneeInR: a.kneeInR,
    handL: opt(a.handL, b.handL, k), handR: opt(a.handR, b.handR, k), absL: opt(a.absL, b.absL, k), absR: opt(a.absR, b.absR, k),
    elbInL: a.elbInL, elbInR: a.elbInR,
  };
}

const ease = (k: number) => k * k * k * (k * (k * 6 - 15) + 10);
export function frontLoopLength(a: FrontAnim): number {
  const sum = a.frames.reduce((s, f) => s + f[1] + (f[2] ?? 0), 0);
  return a.loop === "fade" ? sum - a.frames[0]![1] + 0.5 : sum;
}
export function frontPoseAt(a: FrontAnim, tRaw: number): { pose: FPose; alpha: number } {
  const total = frontLoopLength(a);
  const t = ((tRaw % total) + total) % total;
  const n = a.frames.length;
  let acc = 0;
  for (let i = 0; i < n; i++) {
    const [pose, d, hold = 0] = a.frames[i]!;
    const move = a.loop === "fade" && i === 0 ? 0 : d;
    if (t < acc + move) return { pose: mixFront(a.frames[(i + n - 1) % n]![0], pose, ease((t - acc) / move)), alpha: 1 };
    acc += move;
    if (t < acc + hold) return { pose, alpha: 1 };
    acc += hold;
  }
  const k = (t - acc) / 0.5;
  return k < 0.5 ? { pose: a.frames[n - 1]![0], alpha: 1 - k * 2 } : { pose: a.frames[0]![0], alpha: (k - 0.5) * 2 };
}

export interface FShape { k: "line"; a: Vec; b: Vec; w: number; role: "near" | "prop" }
export interface FCircle { k: "circle"; c: Vec; r: number; role: "near" | "prop"; fill?: boolean }
export interface FView { box: [number, number, number, number]; unit: number; floor: [number, number] }
const sv = (p: Vec): Vec => [p[0], -p[1]];

const pts = (j: FJoints): Vec[] => [j.head, j.shoulderL, j.shoulderR, j.hipL, j.hipR, j.kneeL, j.kneeR, j.ankleL, j.ankleR, j.footL, j.footR, j.elbowL, j.elbowR, j.wristL, j.wristR];
export function viewForFront(anim: FrontAnim): FView {
  let minX = Infinity, maxX = -Infinity, maxY = 0;
  const take = (p: Vec, r = 0) => { minX = Math.min(minX, p[0] - r); maxX = Math.max(maxX, p[0] + r); maxY = Math.max(maxY, p[1] + r); };
  const n = anim.frames.length;
  for (let i = 0; i < n; i++) for (let k = 0; k <= 6; k++) {
    const j = solveFront(mixFront(anim.frames[i]![0], anim.frames[(i + 1) % n]![0], k / 6));
    for (const p of pts(j)) take(p);
    take(j.head, FLEN.head);
  }
  for (const p of anim.props ?? []) {
    if (p.t === "rect") { take([p.x, p.y]); take([p.x + p.w, p.y + p.h]); }
    else if (p.t === "line") { take(p.a); take(p.b); }
    else if (p.t === "dot") take(p.at, p.r);
    else if (p.t === "link" && Array.isArray(p.b)) take(p.b);
  }
  const needW = maxX - minX + 28, needH = maxY + 26;
  const W = Math.max(needW, (needH * 4) / 3, 110);
  const H = (W * 3) / 4;
  const cx = (minX + maxX) / 2;
  return { box: [cx - W / 2, -(H - 12), W, H], unit: W / 160, floor: [cx - W / 2, cx + W / 2] };
}

export function shapesForFront(j: FJoints, anim: FrontAnim, view: FView): Array<FShape | FCircle> {
  const u = view.unit;
  const out: Array<FShape | FCircle> = [];
  const L = (a: Vec, b: Vec, w = 3.6, role: "near" | "prop" = "near"): FShape => ({ k: "line", a: sv(a), b: sv(b), w: w * u, role });
  out.push(L([view.floor[0], 0], [view.floor[1], 0], 1, "prop"));
  const named = (n: FJointName): Vec => ({ wristL: j.wristL, wristR: j.wristR, kneeL: j.kneeL, kneeR: j.kneeR, ankleL: j.ankleL, ankleR: j.ankleR, hip: j.hip })[n];
  for (const p of anim.props ?? []) {
    if (p.t === "rect") out.push(L([p.x, p.y + p.h], [p.x + p.w, p.y + p.h], 1.6, "prop"), L([p.x + p.w, p.y + p.h], [p.x + p.w, p.y], 1.6, "prop"), L([p.x + p.w, p.y], [p.x, p.y], 1.6, "prop"), L([p.x, p.y], [p.x, p.y + p.h], 1.6, "prop"));
    else if (p.t === "line") out.push(L(p.a, p.b, 1.6, "prop"));
    else if (p.t === "dot") out.push({ k: "circle", c: sv(p.at), r: p.r * u, role: "prop", fill: true });
    else if (p.t === "link") out.push(L(named(p.a), typeof p.b === "string" ? named(p.b) : p.b, 1, "prop"));
  }
  out.push(L(j.shoulderL, j.shoulderR, 4), L(j.hipL, j.hipR, 4), L(j.hip, j.shoulderC, 4.4), L(j.shoulderC, j.neck), { k: "circle", c: sv(j.head), r: FLEN.head, role: "near" });
  out.push(L(j.hipL, j.kneeL), L(j.kneeL, j.ankleL), L(j.ankleL, j.footL), L(j.hipR, j.kneeR), L(j.kneeR, j.ankleR), L(j.ankleR, j.footR));
  out.push(L(j.shoulderL, j.elbowL), L(j.elbowL, j.wristL), L(j.shoulderR, j.elbowR), L(j.elbowR, j.wristR));
  for (const p of anim.props ?? []) if (p.t === "plate") { const at = p.at === "wristL" ? j.wristL : j.wristR; out.push({ k: "circle", c: sv(at), r: 6, role: "prop" }, { k: "circle", c: sv(at), r: 1.6, role: "near", fill: true }); }
  return out;
}
