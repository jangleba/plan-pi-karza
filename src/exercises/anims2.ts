import type { Anim, Prop } from "./anims";
import { bodyLine, type Pose, type Vec } from "./figure";

/**
 * Animacje uzupełniające (widok z boku, ta sama sylwetka z kresek co w anims.ts). Kąty w stawach wynikają z geometrii:
 * `hipAt` liczy biodro z nachylenia goleni i kąta uda, więc przysiady mają realne zakresy (np. „równolegle” = udo poziomo).
 * Rysunki są szkicem do przeglądu trenera (media.reviewed = false).
 */
const r = (d: number) => (d * Math.PI) / 180;
const A0: Vec = [0, 6];
const P = (o: Partial<Pose> & Pick<Pose, "hip">): Pose => ({ trunk: 0, ankA: A0, ...o });
/** Biodro nad stopą stojącą na ziemi: nachylenie goleni (stopnie do przodu) i kąt uda od pionu (ujemny = biodro za kolanem). */
const hipAt = (shank: number, thigh: number, ank: Vec = A0): Vec => {
  const k: Vec = [ank[0] + 25 * Math.sin(r(shank)), ank[1] + 25 * Math.cos(r(shank))];
  return [k[0] + 25 * Math.sin(r(thigh)), k[1] + 25 * Math.cos(r(thigh))];
};
const wall = (x: number, h = 110): Prop => ({ t: "line", a: [x, 0], b: [x, h] });
const rect = (x: number, y: number, w: number, h: number): Prop => ({ t: "rect", x, y, w, h });
const feetTwo = { ankB: [-3, 6] as Vec };

/* ---------- przysiady, wykroki, nogi ---------- */
const hegTop = P({ hip: hipAt(6, 4, [0, 10]), trunk: 6, ankA: [0, 10], toeA: 45, ankB: [-3, 10], toeB: 45, handA: [9, -6] });
const hegBot = P({ hip: hipAt(38, -96, [0, 10]), trunk: 24, ankA: [0, 10], toeA: 45, ankB: [-3, 10], toeB: 45, handA: [9, -6] });
const bsqTop = P({ hip: hipAt(5, 4), trunk: 4, ...feetTwo, handA: [9, 0] });
const bsqBot = P({ hip: hipAt(30, -92), trunk: 36, ...feetTwo, handA: [9, 0] });

const lpBot = P({ hip: [0, 24], trunk: -58, ankA: [31, 40], toeA: 48, kneeA: 1, handA: [10, 2] });
const lpTop = P({ hip: [0, 24], trunk: -58, ankA: [43, 52], toeA: 48, kneeA: 1, handA: [10, 2] });
const ffTop = P({ hip: [0, 58], trunk: 4, ankA: [14, 16], toeA: 40, ankB: [-22, 13.5], toeB: 75, handA: [8, -14] });
const ffBot = P({ hip: [-1, 38], trunk: 6, ankA: [14, 16], toeA: 40, ankB: [-22, 13.5], toeB: 75, handA: [8, -14] });
const extBot = P({ hip: [0, 33], trunk: -8, ankA: [25, 9], toeA: 20, kneeA: 1, handA: [10, -12] });
const extTop = P({ hip: [0, 33], trunk: -8, ankA: [49, 36], toeA: -15, kneeA: 1, handA: [10, -12] });
const kickTop = P({ hip: [0, 55], trunk: 4, ankA: [0, 6], ankB: [-14, 13.5], toeB: 75, handA: [3, -27] });
const kickBot = P({ hip: [-12, 50], trunk: 66, ankA: [0, 6], ankB: [-24, 13.5], toeB: 75, handA: [3, -27] });
const rbTop = P({ hip: hipAt(3, 4), trunk: 4, ...feetTwo, handA: [3, -27] });
const rbLunge = P({ hip: [-4, 34], trunk: 6, ankA: [10, 6], ankB: [-38, 12], toeB: 75, handA: [3, -27] });
const stepOn = P({ hip: [0, 56], trunk: 3, ankA: [0, 6], ankB: [-3, 6] });

const prone = (ank: Vec, extra: Partial<Pose> = {}): Pose => P({ hip: [0, 22], trunk: 90, ankA: ank, kneeA: -1, toeA: 25, handA: [14, -6], ...extra });
const seatedCurl = (ank: Vec): Pose => P({ hip: [0, 34], trunk: -6, ankA: ank, toeA: -10, kneeA: 1, handA: [10, -14] });

const bridgeBall = (out: boolean): Pose => P({ hip: [-32, out ? 20 : 27], trunk: out ? -105 : -118, ankA: out ? [14, 16] : [-8, 16], toeA: 20, handA: [22, -2], elb: 1 });
const ht = (hipY: number, trunk: number): Pose => P({ hip: [-27, hipY], trunk, ankA: [0, 6], handA: [24, 10], elb: 1 });
const sitCalf = (up: boolean): Pose => P({ hip: [-25, 31], trunk: 2, ankA: up ? [2, 14] : [0, 6], toeA: up ? 62 : undefined, handA: [10, -14] });

/* ---------- góra ciała ---------- */
const inclBot = P({ hip: [0, 30], trunk: -55, ankA: [24, 6], handA: [5, 8] });
const inclTop = P({ hip: [0, 30], trunk: -55, ankA: [24, 6], handA: [8, 27] });
const floorBot = P({ hip: [0, 10], trunk: -90, ankA: [26, 6], kneeA: 1, handA: [0, 12] });
const floorTop = P({ hip: [0, 10], trunk: -90, ankA: [26, 6], kneeA: 1, handA: [2, 27] });
const ohpBot = P({ hip: [0, 56], trunk: 0, ...feetTwo, handA: [9, 4] });
const ohpTop = P({ hip: [0, 56], trunk: 0, ...feetTwo, handA: [3, 28] });
const hkBot = P({ hip: [-2, 34], trunk: 0, ankA: [22, 6], ankB: [-26, 13.5], toeB: 75, handA: [10, 2] });
const hkTop = P({ hip: [-2, 34], trunk: 0, ankA: [22, 6], ankB: [-26, 13.5], toeB: 75, handA: [22, 18] });
const stBot = P({ hip: [0, 56], trunk: 0, ...feetTwo, handA: [10, 2] });
const stTop = P({ hip: [0, 56], trunk: 0, ...feetTwo, handA: [22, 17] });
const csRowHang = P({ hip: [-8, 44], trunk: 52, ankA: [-3, 6], handA: [4, -27] });
const csRowPull = P({ hip: [-8, 44], trunk: 52, ankA: [-3, 6], handA: [-10, -13] });
const sRowOut = P({ hip: [0, 22], trunk: 0, ankA: [44, 18], toeA: -15, kneeA: 1, handA: [26, -6], elb: -1 });
const sRowIn = P({ hip: [0, 22], trunk: -6, ankA: [44, 18], toeA: -15, kneeA: 1, handA: [6, -8], elb: -1 });
const pdUp = P({ hip: [0, 26], trunk: 0, ankA: [24, 6], kneeA: 1, handA: [4, 28] });
const pdDown = P({ hip: [0, 26], trunk: -8, ankA: [24, 6], kneeA: 1, handA: [10, -2] });
const hangPose = (shoulderY: number, trunk: number, handX: number, legs: [number, number]): Pose => P({ hip: [0, shoulderY - 36], trunk, ankA: [legs[0], shoulderY - 36 - legs[1]], kneeA: -1, absA: [handX, 125] });
const curl = (hand: Vec) => P({ hip: [0, 56], trunk: 0, ...feetTwo, handA: hand });
const tri = (hand: Vec) => P({ hip: [0, 56], trunk: 0, ...feetTwo, handA: hand });
const pushdown = (hand: Vec) => P({ hip: [0, 56], trunk: 2, ...feetTwo, handA: hand });
const wallPush = (s: Vec) => ({ ...bodyLine([0, 6], s), ankA: [0, 6] as Vec, absA: [46, 62] as Vec });
const plankF = (y: number): Pose => ({ ...bodyLine([0, 12], [82, y]), ankA: [0, 12], toeA: 72, absA: [98, 2] });
const deadBug = (aArm: Vec | null, bLeg: Vec | null): Pose => P({ hip: [0, 10], trunk: -90, ankA: bLeg ?? [22, 36], ankB: [22, 36], kneeA: 1, kneeB: 1, absA: aArm ?? [-36, 36], absB: [-36, 36] });
const birdDog = (ext: boolean): Pose => P({ hip: [-18, 30], trunk: 90, ankA: [-43, 13.5], ankB: ext ? [-66, 30] : [-43, 13.5], kneeA: -1, kneeB: -1, toeA: 75, toeB: 75, absA: [18, 0], absB: ext ? [46, 38] : [18, 0], head: -10 });
const pallof = (hand: Vec) => P({ hip: [0, 56], trunk: 0, ankA: [3, 6], ankB: [-3, 6], handA: hand, elb: -1 });

/* ---------- ruch, mobilność ---------- */
const jog = (p: Partial<Pose>): Pose => P({ hip: [0, 57], trunk: 4, ...p });
const skipMarch = jog({ ankA: [18, 34], toeA: -15, ankB: [-4, 6], handA: [-12, -18], handB: [16, -10] });

const hfrBot = P({ hip: [-4, 33], trunk: 0, ankA: [24, 6], ankB: [-26, 13.5], toeB: 75, handA: [10, -12] });
const hfrTop = P({ hip: [6, 33], trunk: -4, ankA: [24, 6], ankB: [-26, 13.5], toeB: 75, handA: [10, -12] });
const ankleIn = P({ hip: [0, 36], trunk: 10, ankA: [20, 6], ankB: [-20, 6], handA: [14, -4], kneeA: 1 });
const ankleRock = (kx: number): Pose => P({ hip: [kx - 8, 35], trunk: 6, ankA: [-2, 6], ankB: [-26, 13.5], toeB: 75, handA: [16, 4] });

const swingFront = P({ hip: [0, 56], trunk: 2, ankA: [0, 6], ankB: [35, 21], toeB: -25, kneeB: 1, handA: [8, -12], handB: [-10, -14] });
const swingBack = P({ hip: [0, 56], trunk: 4, ankA: [0, 6], ankB: [-28, 16], toeB: 45, kneeB: 1, handA: [8, -12], handB: [-10, -14] });
const hugUp = P({ hip: [0, 57], trunk: 2, ankA: [0, 6], ankB: [8, 40], toeB: 20, kneeB: 1, absA: [12, 70], absB: [12, 70] });
const hugDown = P({ hip: [0, 57], trunk: 2, ankA: [0, 6], ankB: [-3, 6], handA: [4, -26] });
const bridgeMarch = (lifted: "A" | "B"): Pose => P({ hip: [-32, 26], trunk: -118, ankA: lifted === "A" ? [14, 40] : [0, 6], ankB: lifted === "B" ? [14, 40] : [0, 6], toeA: lifted === "A" ? -30 : undefined, toeB: lifted === "B" ? -30 : undefined, kneeA: 1, kneeB: 1, handA: [22, -2], elb: 1 });

export const ANIMS_EXTRA = {
  "leg-swing-fb": { loop: "cycle", frames: [[swingFront, 0.9], [swingBack, 0.9]] },
  "knee-hug-walk": { loop: "cycle", frames: [[hugDown, 0.7], [hugUp, 0.8, 0.5]] },
  "bridge-march": { loop: "cycle", frames: [[bridgeMarch("A"), 0.8, 0.2], [bridgeMarch("B"), 0.8, 0.2]] },
  "squat-heels": { loop: "cycle", frames: [[hegTop, 1.0], [hegBot, 1.2, 0.2]], props: [rect(-8, 0, 20, 4), { t: "plate", at: "wristA" }] },
  "squat-band": { loop: "cycle", frames: [[bsqTop, 1.0], [bsqBot, 1.1, 0.2]], props: [{ t: "tie", from: "wristA", to: [-2, 0] }, { t: "tie", from: "wristA", to: [4, 0] }] },
  "leg-press": {
    loop: "cycle", frames: [[lpTop, 1.0], [lpBot, 1.6, 0.2]],
    props: [{ t: "line", a: [20, 10], b: [60, 70] }, { t: "line", a: [-14, 18], b: [-36, 52] }, { t: "line", a: [-14, 18], b: [14, 18] }],
  },
  "split-front-elevated": { loop: "cycle", frames: [[ffTop, 1.0], [ffBot, 1.1, 0.2]], props: [rect(2, 0, 24, 10)] },
  "leg-extension": { loop: "cycle", frames: [[extBot, 1.0], [extTop, 1.0, 0.4]], props: [rect(-12, 26, 40, 4), { t: "line", a: [-12, 26], b: [-14, 62] }] },
  "rdl-kickstand": { loop: "cycle", frames: [[kickTop, 1.2], [kickBot, 1.4, 0.2]], props: [{ t: "plate", at: "wristA" }] },
  "rdl-band": { loop: "cycle", frames: [[P({ hip: [0, 54], trunk: 4, ankA: [0, 6], ankB: [-2, 7], handA: [3, -27] }), 1.2], [P({ hip: [-6, 52], trunk: 76, ankA: [0, 6], ankB: [-2, 7], handA: [3, -27] }), 1.4, 0.2]], props: [{ t: "tie", from: "wristA", to: [0, 0] }] },
  "leg-curl-prone": {
    loop: "cycle", frames: [[prone([-50, 22]), 1.0], [prone([-24, 50], { toeA: 60 }), 1.1, 0.3]],
    props: [rect(-30, 12, 70, 8), { t: "line", a: [-52, 22], b: [-52, 44] }],
  },
  "leg-curl-seated": { loop: "cycle", frames: [[seatedCurl([49, 34]), 1.0], [seatedCurl([22, 8]), 1.1, 0.3]], props: [rect(-14, 28, 34, 4), { t: "line", a: [-14, 30], b: [-18, 66] }] },
  "leg-curl-ball": { loop: "cycle", frames: [[bridgeBall(false), 1.2], [bridgeBall(true), 1.5, 0.3]], props: [{ t: "dot", at: [-8, 11], r: 9 }] },
  "leg-curl-band": {
    loop: "cycle", frames: [[prone([-50, 22]), 1.0], [prone([-24, 50], { toeA: 60 }), 1.1, 0.3]],
    props: [rect(-30, 12, 70, 8), { t: "tie", from: "ankleA", to: [-92, 6] }, { t: "dot", at: [-92, 6], r: 2.6 }],
  },
  "hip-thrust-bar": { loop: "cycle", frames: [[ht(12, -74), 0.9], [ht(32, -105), 0.9, 0.5]], props: [rect(-78, 0, 24, 19), { t: "plate", at: "hip" }] },
  "hip-thrust-band": { loop: "cycle", frames: [[ht(12, -74), 0.9], [ht(32, -105), 0.9, 0.5]], props: [rect(-78, 0, 24, 19), { t: "tie", from: "hip", to: [-40, 0] }, { t: "tie", from: "hip", to: [-14, 0] }] },
  "calf-seated": { loop: "cycle", frames: [[sitCalf(false), 1.0, 0.1], [sitCalf(true), 0.9, 0.4]], props: [rect(-48, 0, 32, 20), { t: "plate", at: "kneeA" }, rect(-6, 0, 18, 4)] },
  "reverse-lunge": { loop: "cycle", frames: [[rbTop, 0.9], [rbLunge, 1.0, 0.3]] },
  "wall-sit": { loop: "cycle", frames: [[P({ hip: [-8, 32], trunk: 0, ankA: [17, 6], toeA: undefined, handA: [12, -22] }), 1.0], [P({ hip: [-8, 31], trunk: 0, ankA: [17, 6], handA: [12, -22] }), 1.0]], props: [wall(-14)] },
  /* ---- góra ---- */
  "bench-incline": {
    loop: "cycle", frames: [[inclTop, 1.0, 0.2], [inclBot, 1.2, 0.2]],
    props: [{ t: "line", a: [6, 24], b: [-30, 56] }, { t: "line", a: [-2, 24], b: [-2, 0] }, { t: "plate", at: "wristA" }],
  },
  "floor-press": { loop: "cycle", frames: [[floorTop, 0.9, 0.2], [floorBot, 1.1, 0.2]], props: [{ t: "plate", at: "wristA" }] },
  "press-overhead": { loop: "cycle", frames: [[ohpBot, 1.0, 0.1], [ohpTop, 1.1, 0.3]], props: [{ t: "plate", at: "wristA" }] },
  "landmine-hk": { loop: "cycle", frames: [[hkBot, 0.9], [hkTop, 0.9, 0.3]], props: [{ t: "tie", from: "wristA", to: [-60, 6] }, { t: "dot", at: [-60, 6], r: 2.6 }] },
  "landmine-st": { loop: "cycle", frames: [[stBot, 0.9], [stTop, 0.9, 0.3]], props: [{ t: "tie", from: "wristA", to: [-60, 6] }, { t: "dot", at: [-60, 6], r: 2.6 }] },
  "row-supported": { loop: "cycle", frames: [[csRowHang, 1.0], [csRowPull, 0.8, 0.3]], props: [{ t: "line", a: [10, 30], b: [24, 62] }, { t: "plate", at: "wristA" }] },
  "row-seated": { loop: "cycle", frames: [[sRowOut, 1.0], [sRowIn, 0.9, 0.3]], props: [rect(-10, 14, 24, 6), { t: "tie", from: "wristA", to: [96, 30] }, { t: "dot", at: [96, 30], r: 2.6 }] },
  "row-band": { loop: "cycle", frames: [[sRowOut, 1.0], [sRowIn, 0.9, 0.3]], props: [rect(-10, 14, 24, 6), { t: "tie", from: "wristA", to: [92, 24] }, { t: "dot", at: [92, 24], r: 2.6 }] },
  pulldown: {
    loop: "cycle", frames: [[pdUp, 1.0], [pdDown, 1.1, 0.3]],
    props: [rect(-12, 22, 36, 4), { t: "line", a: [18, 34], b: [30, 34] }, { t: "tie", from: "wristA", to: [8, 124] }, { t: "dot", at: [8, 124], r: 2.6 }],
  },
  "pulldown-band": { loop: "cycle", frames: [[pdUp, 1.0], [pdDown, 1.1, 0.3]], props: [rect(-12, 22, 36, 4), { t: "tie", from: "wristA", to: [8, 124] }, { t: "dot", at: [8, 124], r: 2.6 }] },
  "pull-up": {
    loop: "cycle", frames: [[hangPose(96, 0, 6, [-2, 47]), 1.2], [hangPose(113, -4, 6, [-6, 47]), 1.2, 0.4]],
    props: [{ t: "line", a: [-14, 125], b: [26, 125] }],
  },
  "chin-up": {
    loop: "cycle", frames: [[hangPose(96, 0, 8, [-2, 47]), 1.2], [hangPose(113, -10, 8, [-8, 47]), 1.2, 0.4]],
    props: [{ t: "line", a: [-14, 125], b: [26, 125] }],
  },
  "pull-up-band": {
    loop: "cycle", frames: [[hangPose(96, 0, 6, [-4, 24]), 1.3], [hangPose(113, -4, 6, [-8, 24]), 1.3, 0.4]],
    props: [{ t: "line", a: [-14, 125], b: [26, 125] }, { t: "tie", from: "ankleA", to: [-4, 125] }],
  },
  "pull-up-assist": {
    loop: "cycle", frames: [[hangPose(96, 0, 6, [-6, 24]), 1.3], [hangPose(113, -4, 6, [-10, 24]), 1.3, 0.4]],
    props: [{ t: "line", a: [-14, 125], b: [26, 125] }, rect(-20, 22, 30, 4)],
  },
  "curl-db": { loop: "cycle", frames: [[curl([3, -27]), 0.9], [curl([14, -4]), 1.1, 0.3]], props: [{ t: "plate", at: "wristA" }] },
  "curl-band": { loop: "cycle", frames: [[curl([3, -27]), 0.9], [curl([14, -4]), 1.1, 0.3]], props: [{ t: "tie", from: "wristA", to: [0, 0] }] },
  "triceps-overhead": { loop: "cycle", frames: [[tri([2, 28]), 1.0], [tri([-6, 6]), 1.2, 0.3]], props: [{ t: "plate", at: "wristA" }] },
  pushdown: { loop: "cycle", frames: [[pushdown([12, -2]), 0.8], [pushdown([6, -26]), 0.9, 0.3]], props: [{ t: "tie", from: "wristA", to: [8, 120] }, { t: "dot", at: [8, 120], r: 2.6 }] },
  "wall-pushup": { loop: "cycle", frames: [[wallPush([36, 78]), 1.0], [wallPush([40, 70]), 1.0, 0.2]], props: [wall(46, 100)] },
  "plank-front": { loop: "cycle", frames: [[plankF(18), 1.5], [plankF(17), 1.5]] },
  "dead-bug": { loop: "cycle", frames: [[deadBug(null, null), 1.0, 0.3], [deadBug([-62, 8], [48, 10]), 1.6, 0.3], [deadBug(null, null), 1.0, 0.3]] },
  "bird-dog": { loop: "cycle", frames: [[birdDog(false), 1.0, 0.2], [birdDog(true), 1.4, 1.0]] },
  "pallof-press": { loop: "cycle", frames: [[pallof([10, -4]), 1.0], [pallof([27, -2]), 1.0, 0.8]], props: [{ t: "tie", from: "wristA", to: [4, 62] }, { t: "dot", at: [4, 62], r: 2.6 }] },
  /* ---- mobilność i bieg ---- */
  "march-a": { loop: "cycle", frames: [[skipMarch, 0.7], [{ ...skipMarch, ankA: skipMarch.ankB!, ankB: skipMarch.ankA, toeA: skipMarch.toeB, toeB: skipMarch.toeA, handA: skipMarch.handB, handB: skipMarch.handA }, 0.7]] },
  "hip-flexor-rock": { loop: "cycle", frames: [[hfrBot, 1.2], [hfrTop, 1.2, 0.4]], props: [rect(-34, 0, 14, 4)] },
  "ankle-rock": { loop: "cycle", frames: [[ankleRock(8), 1.0], [ankleRock(22), 1.1, 0.3]], props: [wall(34, 70)] },
  "squat-to-stand": {
    loop: "cycle",
    frames: [[P({ hip: [-6, 50], trunk: 82, ...feetTwo, handA: [4, -26] }), 1.0, 0.3], [P({ hip: hipAt(32, -95), trunk: 30, ...feetTwo, handA: [4, -12] }), 1.2, 0.3], [P({ hip: [0, 56], trunk: 0, ...feetTwo, handA: [3, 28], elb: -1 }), 1.1, 0.2]],
  },
} satisfies Record<string, Anim>;

export type ExtraAnimKey = keyof typeof ANIMS_EXTRA;
