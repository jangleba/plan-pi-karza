import type { Anim, Prop } from "./anims";
import { bodyLine, type Pose, type Vec } from "./figure";

/** Animacje uzupełniające, część 2 (widok z boku): reszta puli silnika możliwa do pokazania z boku. Szkice do przeglądu trenera. */
const r = (d: number) => (d * Math.PI) / 180;
const A0: Vec = [0, 6];
const P = (o: Partial<Pose> & Pick<Pose, "hip">): Pose => ({ trunk: 0, ankA: A0, ...o });
const hipAt = (shank: number, thigh: number, ank: Vec = A0): Vec => {
  const k: Vec = [ank[0] + 25 * Math.sin(r(shank)), ank[1] + 25 * Math.cos(r(shank))];
  return [k[0] + 25 * Math.sin(r(thigh)), k[1] + 25 * Math.cos(r(thigh))];
};
const rect = (x: number, y: number, w: number, h: number): Prop => ({ t: "rect", x, y, w, h });
const wallLine = (x: number, h = 110): Prop => ({ t: "line", a: [x, 0], b: [x, h] });
const plate = (at: "wristA" | "shoulder" | "hip" | "kneeA" = "wristA"): Prop => ({ t: "plate", at });
const tie = (from: "wristA" | "ankleA" | "hip", to: Vec): Prop[] => [{ t: "tie", from, to }, { t: "dot", at: to, r: 2.6 }];
const B: Vec = [-3, 6];
const swap = (p: Pose): Pose => ({ ...p, ankA: p.ankB ?? p.ankA, ankB: p.ankA, toeA: p.toeB, toeB: p.toeA, kneeA: p.kneeB, kneeB: p.kneeA, handA: p.handB, handB: p.handA, absA: p.absB, absB: p.absA });
const stand = (h: Vec = [3, -27]): Pose => P({ hip: [0, 56], ankB: B, handA: h });
const squat = (shank: number, thigh: number, trunk: number, hand: Vec, extra: Partial<Pose> = {}): Pose => P({ hip: hipAt(shank, thigh), trunk, ankB: B, handA: hand, ...extra });
const hinge = (hipX: number, hipY: number, trunk: number, extra: Partial<Pose> = {}): Pose => P({ hip: [hipX, hipY], trunk, ankB: [-2, 7], handA: [3, -27], ...extra });
const iso = (p: Pose, dy = 0.8): Pose => ({ ...p, hip: [p.hip[0], p.hip[1] + dy] });

/* ---- stały zestaw póz ---- */
const lungeFront: Pose = P({ hip: [6, 34], trunk: 5, ankA: [34, 6], ankB: [-16, 13.5], toeB: 75, handA: [3, -27] });
const splitHold: Pose = P({ hip: [0, 32], trunk: 3, ankA: [16, 6], ankB: [-18, 13.5], toeB: 75, handA: [3, -27] });
const runStride = (trunk: number, lean = 0): Pose => P({ hip: [lean, 54], trunk, ankA: [-26, 18], toeA: 70, ankB: [16, 36], toeB: -10, handA: [14, -6], handB: [-14, -18] });
const kneeUp = (trunk = 4): Pose => P({ hip: [0, 57], trunk, ankA: [22, 40], toeA: -15, ankB: [-4, 6], handA: [-10, -18], handB: [14, -8] });
const wallLean = (kneeA: boolean): Pose => ({ ...bodyLine([0, 6], [30, 86]), ankA: kneeA ? [26, 36] : [0, 6], ankB: kneeA ? [0, 6] : [26, 36], toeA: kneeA ? -15 : undefined, toeB: kneeA ? undefined : -15, absA: [44, 80], absB: [44, 80] });
const bridgeUp = (ankA: Vec, ankB: Vec): Pose => P({ hip: [-32, 26], trunk: -118, ankA, ankB, kneeA: 1, kneeB: 1, handA: [22, -2], elb: 1 });
const prone = (_shoulder: number, handAbs: Vec): Pose => P({ hip: [0, 10], trunk: 90, ankA: [-50, 10], toeA: 45, absA: handAbs, elb: 1 });
const supine = (o: Partial<Pose>): Pose => P({ hip: [0, 10], trunk: -90, ...o });

const RAW = {
  /* ---------- przysiady, martwe ciągi ---------- */
  "squat-box": { loop: "cycle", frames: [[squat(5, 4, 4, [26, -2]), 1.0], [squat(28, -80, 34, [26, -2]), 1.1, 0.4]], props: [rect(-34, 0, 24, 24)] },
  "squat-front-dbs": { loop: "cycle", frames: [[squat(5, 4, 4, [9, 2]), 1.0], [squat(30, -92, 24, [9, 2]), 1.2, 0.2]], props: [plate("wristA")] },
  "squat-front-bar": { loop: "cycle", frames: [[squat(5, 4, 4, [10, 5], { elb: 1 }), 1.0], [squat(30, -94, 22, [10, 5], { elb: 1 }), 1.2, 0.2]], props: [plate("shoulder")] },
  "squat-zercher": { loop: "cycle", frames: [[squat(5, 4, 4, [10, -12]), 1.0], [squat(30, -92, 26, [10, -12]), 1.2, 0.2]], props: [plate("wristA")] },
  "squat-landmine": { loop: "cycle", frames: [[squat(5, 4, 4, [10, -4]), 1.0], [squat(32, -94, 24, [10, -4]), 1.2, 0.2]], props: tie("wristA", [-60, 4]) },
  "squat-belt": { loop: "cycle", frames: [[squat(4, 4, 2, [10, -10]), 1.1], [squat(26, -94, 12, [10, -10]), 1.3, 0.2]], props: [plate("hip")] },
  "squat-safety-bar": { loop: "cycle", frames: [[squat(5, 4, 4, [10, -2]), 1.0], [squat(30, -92, 32, [10, -2]), 1.2, 0.2]], props: [plate("shoulder")] },
  "squat-spanish": { loop: "cycle", frames: [[P({ hip: hipAt(0, -90), trunk: -8, ankA: [0, 6], ankB: B, handA: [10, -14] }), 1.5], [P({ hip: [hipAt(0, -90)[0], hipAt(0, -90)[1] + 0.8], trunk: -8, ankA: [0, 6], ankB: B, handA: [10, -14] }), 1.5]], props: [{ t: "tie", from: "hip", to: [-64, 30] }, { t: "dot", at: [-64, 30], r: 2.6 }, { t: "line", a: [-2, 31], b: [-64, 30] }] },
  "squat-iso-bar": { loop: "cycle", frames: [[squat(30, -90, 40, [10, 2]), 1.5], [iso(squat(30, -90, 40, [10, 2])), 1.5]], props: [plate("shoulder")] },
  "squat-iso-overcoming": { loop: "cycle", frames: [[squat(20, -60, 30, [10, 4]), 1.2], [iso(squat(20, -60, 30, [10, 4]), 0.6), 1.2]], props: [plate("shoulder"), { t: "line", a: [-14, 82], b: [18, 82] }, { t: "line", a: [-14, 82], b: [-14, 0] }, { t: "line", a: [18, 82], b: [18, 0] }] },
  "hinge-dowel": { loop: "cycle", frames: [[hinge(0, 54, 4, { handA: [-4, -20] }), 1.2], [hinge(-14, 50, 62, { handA: [-4, -20] }), 1.4, 0.3]], props: [{ t: "line", a: [-9, 98], b: [-12, 24] }] },
  "rdl-bar": { loop: "cycle", frames: [[hinge(0, 54, 4), 1.2], [hinge(-8, 52, 74, { ankB: [-3, 7] }), 1.4, 0.2]], props: [plate("wristA")] },
  "rdl-landmine": { loop: "cycle", frames: [[hinge(0, 54, 4), 1.2], [hinge(-8, 52, 74), 1.4, 0.2]], props: tie("wristA", [-56, 4]) },
  "deadlift-trap": { loop: "cycle", frames: [[stand([2, -27]), 1.0], [P({ hip: hipAt(24, -66), trunk: 42, ankB: B, handA: [4, -29] }), 1.2, 0.3]], props: [plate("wristA")] },
  "deadlift-kb": { loop: "cycle", frames: [[stand([2, -27]), 1.0], [P({ hip: hipAt(22, -62), trunk: 46, ankB: B, handA: [8, -29] }), 1.2, 0.3]], props: [plate("wristA")] },
  "deadlift-bar": { loop: "cycle", frames: [[stand([2, -27]), 1.0], [P({ hip: hipAt(26, -74), trunk: 52, ankB: B, handA: [6, -29] }), 1.2, 0.3]], props: [plate("wristA")] },
  "bridge-long-lever": { loop: "cycle", frames: [[bridgeUp([14, 6], [14, 6]), 1.4], [{ ...bridgeUp([14, 6], [14, 6]), hip: [-32, 27] }, 1.4]] },
  "pull-through": { loop: "cycle", frames: [[hinge(0, 54, 4, { handA: [3, -26] }), 1.2], [hinge(-14, 50, 62, { handA: [-4, -29] }), 1.3, 0.2]], props: tie("wristA", [-72, 8]) },
  "hinge-iso-strap": { loop: "cycle", frames: [[hinge(-10, 52, 44), 1.4], [iso(hinge(-10, 52, 44), 0.6), 1.4]], props: [{ t: "tie", from: "hip", to: [-60, 52] }, { t: "dot", at: [-60, 52], r: 2.6 }] },
  "mid-thigh-pull": { loop: "cycle", frames: [[P({ hip: hipAt(22, -66), trunk: 38, ankB: B, handA: [4, -29] }), 1.2], [iso(P({ hip: hipAt(22, -66), trunk: 38, ankB: B, handA: [4, -29] }), 0.5), 1.2]], props: [plate("wristA"), { t: "line", a: [-14, 38], b: [26, 38] }, { t: "line", a: [-14, 38], b: [-14, 0] }, { t: "line", a: [26, 38], b: [26, 0] }] },
  /* ---------- wykroki, kolano, łydki ---------- */
  "lunge-forward": { loop: "cycle", frames: [[stand(), 0.8], [lungeFront, 0.9, 0.3]] },
  "lunge-walking": { loop: "cycle", frames: [[lungeFront, 0.9, 0.2], [stand(), 0.7], [swap({ ...lungeFront, ankA: [-16, 13.5], toeA: 75, ankB: [34, 6], toeB: undefined, kneeA: undefined }), 0.9, 0.2], [stand(), 0.7]] },
  "step-down": { loop: "cycle", frames: [[P({ hip: [0, 70], trunk: 3, ankA: [0, 20], ankB: [12, 22], handA: [12, -14] }), 1.3], [P({ hip: hipAt(32, -60, [0, 20]), trunk: 14, ankA: [0, 20], ankB: [10, 7], handA: [14, -10] }), 1.6, 0.3]], props: [rect(-24, 0, 44, 14)] },
  "split-iso": { loop: "cycle", frames: [[splitHold, 1.5], [iso(splitHold, 0.6), 1.5]] },
  "split-rear-iso": { loop: "cycle", frames: [[P({ hip: [0, 36], trunk: 3, ankA: [20, 6], ankB: [-26, 42], toeB: 75, handA: [3, -27] }), 1.5], [P({ hip: [0, 35.4], trunk: 3, ankA: [20, 6], ankB: [-26, 42], toeB: 75, handA: [3, -27] }), 1.5]], props: [rect(-44, 0, 24, 40)] },
  "curl-standing-cable": { loop: "cycle", frames: [[P({ hip: [0, 56], ankA: [-4, 8], ankB: [3, 6], toeA: 30, handA: [10, -14] }), 1.0], [P({ hip: [0, 56], ankA: [-24, 36], ankB: [3, 6], toeA: 50, handA: [10, -14] }), 1.1, 0.3]], props: tie("ankleA", [56, 12]) },
  "curl-slider-single": { loop: "cycle", frames: [[bridgeUp([-8, 6], [10, 42]), 1.2], [bridgeUp([12, 6], [10, 42]), 1.5, 0.3]] },
  "curl-iso-seated": { loop: "cycle", frames: [[P({ hip: [0, 34], trunk: -6, ankA: [22, 8], toeA: -10, kneeA: 1, handA: [10, -14] }), 1.5], [P({ hip: [0, 34], trunk: -6, ankA: [22, 8.5], toeA: -10, kneeA: 1, handA: [10, -14] }), 1.5]], props: [rect(-14, 28, 34, 4), { t: "line", a: [-14, 30], b: [-18, 66] }] },
  "bridge-walkout": { loop: "cycle", frames: [[bridgeUp([-6, 6], [-6, 6]), 0.8], [bridgeUp([12, 6], [-6, 6]), 0.7], [bridgeUp([12, 6], [12, 6]), 0.7], [bridgeUp([-6, 6], [12, 6]), 0.7]] },
  "calf-bent-knee": { loop: "cycle", frames: [[P({ hip: hipAt(10, -20), trunk: 6, ankA: [0, 6], ankB: [-14, 30], handA: [10, -10] }), 1.0], [P({ hip: [hipAt(10, -20)[0] + 4, hipAt(10, -20)[1] + 6], trunk: 6, ankA: [4, 14], toeA: 60, ankB: [-14, 36], handA: [10, -10] }), 1.0, 0.4]] },
  "calf-iso": { loop: "cycle", frames: [[P({ hip: [5, 63], trunk: 2, ankA: [5, 14], toeA: 60, ankB: [2, 14], toeB: 60 }), 1.5], [P({ hip: [5, 62.3], trunk: 2, ankA: [5, 14], toeA: 60, ankB: [2, 14], toeB: 60 }), 1.5]] },
  "calf-iso-bent": { loop: "cycle", frames: [[P({ hip: hipAt(14, -26, [4, 14]), trunk: 6, ankA: [4, 14], toeA: 60, ankB: [0, 14], toeB: 60 }), 1.5], [P({ hip: [hipAt(14, -26, [4, 14])[0], hipAt(14, -26, [4, 14])[1] - 0.7], trunk: 6, ankA: [4, 14], toeA: 60, ankB: [0, 14], toeB: 60 }), 1.5]] },
  tibialis: { loop: "cycle", frames: [[P({ hip: [-6, 52], trunk: 0, ankA: [14, 6], toeA: 25, ankB: [10, 6], toeB: 25, handA: [8, -20] }), 0.9, 0.2], [P({ hip: [-6, 52], trunk: 0, ankA: [14, 6], toeA: -28, ankB: [10, 6], toeB: -28, handA: [8, -20] }), 0.9, 0.4]], props: [wallLine(-12, 90)] },
  "toe-walk": { loop: "cycle", frames: [[P({ hip: [0, 63], trunk: 2, ankA: [10, 20], toeA: 70, ankB: [-12, 16], toeB: 70, handA: [8, -18], handB: [-8, -20] }), 0.5], [P({ hip: [0, 63], trunk: 2, ankA: [-12, 16], toeA: 70, ankB: [10, 20], toeB: 70, handA: [-8, -20], handB: [8, -18] }), 0.5]] },
  /* ---------- góra i core ---------- */
  "push-hold": { loop: "cycle", frames: [[{ ...bodyLine([0, 12], [84, 30]), ankA: [0, 12], toeA: 72, absA: [84, 0] }, 1.5], [{ ...bodyLine([0, 12], [84, 29]), ankA: [0, 12], toeA: 72, absA: [84, 0] }, 1.5]] },
  "chest-press-band": { loop: "cycle", frames: [[P({ hip: [0, 56], ankA: [8, 6], ankB: [-8, 6], handA: [10, -3] }), 0.9], [P({ hip: [0, 56], ankA: [8, 6], ankB: [-8, 6], handA: [27, -2] }), 0.9, 0.3]], props: tie("wristA", [-60, 74]) },
  "pulldown-hk": { loop: "cycle", frames: [[P({ hip: [-2, 34], trunk: 0, ankA: [22, 6], ankB: [-26, 13.5], toeB: 75, handA: [4, 28] }), 1.0], [P({ hip: [-2, 34], trunk: 0, ankA: [22, 6], ankB: [-26, 13.5], toeB: 75, handA: [8, -4] }), 1.1, 0.3]], props: tie("wristA", [6, 124]) },
  "scapular-hang": { loop: "cycle", frames: [[P({ hip: [0, 60], trunk: 0, ankA: [-2, 13], kneeA: -1, absA: [6, 125] }), 1.2], [P({ hip: [0, 62], trunk: 0, ankA: [-2, 15], kneeA: -1, absA: [6, 125] }), 1.2, 0.4]], props: [{ t: "line", a: [-14, 125], b: [26, 125] }] },
  "prone-y": { loop: "cycle", frames: [[prone(1, [62, 6]), 1.2], [prone(1, [62, 22]), 1.2, 0.5]] },
  "pallof-hold": { loop: "cycle", frames: [[P({ hip: [0, 56], ankA: [3, 6], ankB: [-3, 6], handA: [27, -2] }), 1.5], [P({ hip: [0, 56], ankA: [3, 6], ankB: [-3, 6], handA: [27, -2.6] }), 1.5]], props: [{ t: "tie", from: "wristA", to: [4, 62] }, { t: "dot", at: [4, 62], r: 2.6 }] },
  "chop-cable": { loop: "cycle", frames: [[P({ hip: [0, 56], ankA: [8, 6], ankB: [-8, 6], handA: [12, 26] }), 1.0], [P({ hip: [-2, 54], trunk: 12, ankA: [8, 6], ankB: [-8, 6], handA: [10, -22] }), 0.9, 0.3]], props: tie("wristA", [-6, 124]) },
  "lift-cable": { loop: "cycle", frames: [[P({ hip: [-2, 54], trunk: 12, ankA: [8, 6], ankB: [-8, 6], handA: [10, -22] }), 1.0], [P({ hip: [0, 56], ankA: [8, 6], ankB: [-8, 6], handA: [12, 26] }), 0.9, 0.3]], props: tie("wristA", [-6, 4]) },
  "bear-crawl": { loop: "cycle", frames: [[P({ hip: [-18, 28], trunk: 80, ankA: [-26, 13.5], toeA: 75, ankB: [-20, 13.5], toeB: 75, kneeA: 1, kneeB: 1, absA: [24, 6], absB: [12, 6] }), 0.8], [P({ hip: [-18, 28], trunk: 80, ankA: [-20, 13.5], toeA: 75, ankB: [-26, 13.5], toeB: 75, kneeA: 1, kneeB: 1, absA: [12, 6], absB: [24, 6] }), 0.8]] },
  "mb-tall-kneeling": { loop: "cycle", frames: [[P({ hip: [0, 28], ankA: [-25, 13.5], toeA: 75, kneeA: 1, handA: [10, -6] }), 0.5], [P({ hip: [3, 28], ankA: [-22, 13.5], toeA: 75, kneeA: 1, handA: [28, -2] }), 0.25, 0.35]], props: [plate("wristA")] },
  "curl-ball": { loop: "cycle", frames: [[P({ hip: [-32, 30], trunk: -118, ankA: [-4, 19], toeA: 20, kneeA: 1, handA: [22, -2], elb: 1 }), 1.2], [P({ hip: [-32, 30], trunk: -118, ankA: [16, 19], toeA: 20, kneeA: 1, handA: [22, -2], elb: 1 }), 1.5, 0.3]], props: [{ t: "ball", r: 9.5 }] },
  "row-bench-supported": { loop: "cycle", frames: [[P({ hip: [0, 34], trunk: 45, ankA: [-24, 6], handA: [3, -27] }), 1.0], [P({ hip: [0, 34], trunk: 45, ankA: [-24, 6], handA: [-14, -14] }), 0.8, 0.3]], props: [{ t: "line", a: [4, 24], b: [42, 62] }, plate("wristA")] },
  "bike-ride": { loop: "cycle", frames: [0, 90, 180, 270].map((deg) => [P({ hip: [0, 60], trunk: 35, ankA: [14 + 8 * Math.sin(r(deg)), 22 + 8 * Math.cos(r(deg))], toeA: 15, ankB: [14 - 8 * Math.sin(r(deg)), 22 - 8 * Math.cos(r(deg))], toeB: 15, kneeA: 1, kneeB: 1, absA: [38, 66], absB: [38, 66] }), 0.45] as [Pose, number]), props: [{ t: "line", a: [-2, 54], b: [14, 22] }, { t: "line", a: [14, 22], b: [34, 52] }, { t: "line", a: [34, 52], b: [38, 66] }, { t: "dot", at: [14, 22], r: 3 }, { t: "dot", at: [30, 26], r: 8 }, { t: "line", a: [-8, 58], b: [6, 58] }] },
  "row-erg": { loop: "cycle", frames: [[P({ hip: [20, 24], trunk: 20, ankA: [48, 16], toeA: 55, kneeA: 1, absA: [54, 40] }), 0.9], [P({ hip: [-1, 24], trunk: -22, ankA: [48, 16], toeA: 55, kneeA: 1, absA: [4, 46] }), 1.1, 0.3]], props: [rect(-30, 0, 60, 5), { t: "line", a: [44, 6], b: [54, 24] }, { t: "tie", from: "wristA", to: [86, 30] }, { t: "dot", at: [86, 30], r: 8 }] },
  "carry-suitcase": { loop: "cycle", frames: [[P({ hip: [0, 56], trunk: 0, ankA: [12, 6], ankB: [-12, 6], handA: [3, -27], handB: [3, -27] }), 0.5], [P({ hip: [0, 56], trunk: 0, ankA: [-12, 6], ankB: [12, 6], handA: [3, -27], handB: [3, -27] }), 0.5]], props: [plate("wristA")] },
  "crunch-reverse": { loop: "cycle", frames: [[supine({ ankA: [24, 36], kneeA: 1, absA: [-10, 10], elb: 1 }), 0.9], [supine({ hip: [0, 17], trunk: -98, ankA: [8, 34], kneeA: 1, absA: [-12, 14], elb: 1 }), 0.9, 0.3]] },
  hollow: { loop: "cycle", frames: [[supine({ trunk: -84, ankA: [48, 17], absA: [-58, 14] }), 1.5], [supine({ trunk: -84, ankA: [48, 17.6], absA: [-58, 14] }), 1.5]] },
  "slr-active": { loop: "cycle", frames: [[supine({ ankA: [50, 10], ankB: [50, 10], absA: [-10, 10], elb: 1 }), 1.1], [supine({ ankA: [18, 56], ankB: [50, 10], absA: [-10, 10], elb: 1 }), 1.2, 0.4]] },
  "rock-quadruped": { loop: "cycle", frames: [[P({ hip: [-18, 30], trunk: 90, ankA: [-43, 13.5], toeA: 75, kneeA: -1, absA: [18, 0] }), 1.2], [P({ hip: [-26, 26], trunk: 82, ankA: [-43, 13.5], toeA: 75, kneeA: -1, absA: [18, 2] }), 1.3, 0.4]] },
  inchworm: { loop: "cycle", frames: [[P({ hip: [-6, 52], trunk: 60, ankB: B, handA: [3, -27] }), 1.0], [P({ hip: [-4, 48], trunk: 84, ankB: B, handA: [10, -29] }), 0.9], [{ ...bodyLine([0, 6], [80, 36]), ankA: [0, 6], absA: [80, 8] }, 1.2, 0.3]] },
  /* ---------- rzuty piłką ---------- */
  "mb-chest": { loop: "cycle", frames: [[P({ hip: [0, 56], ankA: [6, 6], ankB: [-8, 6], handA: [10, -6] }), 0.5], [P({ hip: [4, 55], trunk: 3, ankA: [6, 6], ankB: [-8, 6], handA: [28, -2] }), 0.25, 0.35]], props: [plate("wristA")] },
  "mb-overhead-forward": { loop: "cycle", frames: [[P({ hip: [-2, 56], trunk: -8, ankA: [6, 6], ankB: [-8, 6], handA: [-6, 27] }), 0.6], [P({ hip: [8, 52], trunk: 24, ankA: [6, 6], ankB: [-8, 6], handA: [22, 6] }), 0.28, 0.4]], props: [plate("wristA")] },
  "mb-backward": { loop: "cycle", frames: [[hinge(-10, 50, 56, { handA: [8, -27] }), 0.7], [P({ hip: [2, 58], trunk: -10, ankA: [4, 12], toeA: 60, ankB: [0, 12], toeB: 60, handA: [-10, 26] }), 0.3, 0.5]], props: [plate("wristA")] },
  "mb-scoop": { loop: "cycle", frames: [[hinge(-10, 50, 56, { handA: [8, -27] }), 0.7], [P({ hip: [4, 57], trunk: 8, ankA: [4, 12], toeA: 60, ankB: [0, 12], toeB: 60, handA: [24, 16] }), 0.3, 0.5]], props: [plate("wristA")] },
  "mb-slam": { loop: "cycle", frames: [[P({ hip: [0, 58], trunk: -4, ankA: [4, 10], toeA: 50, ankB: [0, 10], toeB: 50, handA: [2, 28] }), 0.7, 0.2], [hinge(-8, 46, 50, { handA: [18, -28] }), 0.25, 0.4]], props: [plate("wristA")] },
  /* ---------- siła-moc, skoki ---------- */
  "jump-loaded": { loop: "fade", frames: [[P({ hip: hipAt(24, -66), trunk: 36, ankB: B, handA: [4, -29] }), 0.6, 0.2], [P({ hip: [4, 62], trunk: 6, ankA: [0, 14], toeA: 55, ankB: [-3, 14], toeB: 55, handA: [4, -28] }), 0.25], [P({ hip: [6, 82], trunk: 2, ankA: [2, 32], toeA: 60, ankB: [-1, 32], toeB: 60, handA: [4, -28] }), 0.25], [P({ hip: hipAt(20, -56), trunk: 30, ankB: B, handA: [4, -29] }), 0.3, 0.4]], props: [plate("wristA")] },
  "high-pull": { loop: "cycle", frames: [[hinge(-8, 48, 36, { handA: [3, -27] }), 0.8], [P({ hip: [2, 58], trunk: 2, ankA: [3, 14], toeA: 55, ankB: [0, 14], toeB: 55, handA: [8, -3], elb: 1 }), 0.3, 0.3]], props: [plate("wristA")] },
  "push-press": { loop: "cycle", frames: [[P({ hip: [0, 56], ankA: [4, 6], ankB: [-4, 6], handA: [9, 4], elb: -1 }), 0.8, 0.1], [P({ hip: hipAt(10, -20), trunk: 2, ankA: [4, 6], ankB: [-4, 6], handA: [9, 4] }), 0.3], [P({ hip: [0, 58], trunk: 0, ankA: [4, 10], toeA: 50, ankB: [-4, 10], toeB: 50, handA: [3, 28] }), 0.3, 0.5]], props: [plate("wristA")] },
  "snap-down": { loop: "cycle", frames: [[P({ hip: [0, 64], trunk: 0, ankA: [2, 14], toeA: 60, ankB: [-2, 14], toeB: 60, handA: [4, 20] }), 0.7, 0.3], [squat(24, -56, 24, [14, -12]), 0.18, 0.8]] },
  "snap-down-sl": { loop: "cycle", frames: [[P({ hip: [0, 64], trunk: 0, ankA: [2, 14], toeA: 60, ankB: [-8, 30], toeB: 40, handA: [4, 20] }), 0.7, 0.3], [P({ hip: hipAt(24, -54), trunk: 24, ankA: A0, ankB: [-12, 32], toeB: 40, handA: [14, -12] }), 0.18, 0.8]] },
  "jump-stick-squat": { loop: "fade", frames: [[squat(28, -90, 34, [-14, -10]), 0.6, 0.4], [P({ hip: [4, 62], trunk: 6, ankA: [0, 14], toeA: 55, ankB: [-3, 14], toeB: 55, handA: [12, 20] }), 0.22], [P({ hip: [6, 82], trunk: 2, ankA: [2, 32], toeA: 60, ankB: [-1, 32], toeB: 60, handA: [10, 24] }), 0.22], [squat(22, -60, 28, [12, -8]), 0.25, 1.0]] },
  "jump-stick-cmj": { loop: "fade", frames: [[stand([3, -27]), 0.5, 0.2], [squat(24, -66, 30, [-14, -8]), 0.45], [P({ hip: [6, 84], trunk: 2, ankA: [2, 34], toeA: 60, ankB: [-1, 34], toeB: 60, handA: [10, 26] }), 0.4], [squat(22, -60, 28, [12, -8]), 0.25, 1.0]] },
  "jump-stick-broad": { loop: "fade", frames: [[squat(28, -80, 36, [-16, -10]), 0.6, 0.3], [P({ hip: [34, 70], trunk: 24, ankA: [30, 36], toeA: 30, ankB: [28, 36], handA: [14, 14] }), 0.3], [P({ hip: [60, 50], trunk: 28, ankA: [56, 12], toeA: 30, ankB: [54, 12], handA: [20, -2] }), 0.28], [P({ hip: [52, 40], trunk: 26, ankA: [58, 6], ankB: [56, 6], handA: [22, -4] }), 0.25, 1.0]] },
  "pogo-sl": { loop: "cycle", frames: [[P({ hip: [0, 57], trunk: 3, ankA: [0, 12], toeA: 60, ankB: [-8, 28], toeB: 40, handA: [10, -8] }), 0.25], [P({ hip: [0, 72], trunk: 3, ankA: [0, 27], toeA: 60, ankB: [-8, 40], toeB: 40, handA: [10, -8] }), 0.25]] },
  "pogo-alt": { loop: "cycle", frames: [[P({ hip: [0, 58], trunk: 3, ankA: [0, 12], toeA: 60, ankB: [-8, 30], toeB: 40, handA: [10, -8], handB: [-10, -14] }), 0.25], [P({ hip: [0, 58], trunk: 3, ankA: [-8, 30], toeA: 40, ankB: [0, 12], toeB: 60, handA: [-10, -14], handB: [10, -8] }), 0.25]] },
  "pogo-forward": { loop: "fade", frames: [[P({ hip: [0, 57], trunk: 8, ankA: [0, 12], toeA: 60, ankB: [-3, 12], toeB: 60, handA: [10, -8] }), 0.2], [P({ hip: [16, 72], trunk: 8, ankA: [16, 27], toeA: 60, ankB: [13, 27], toeB: 60, handA: [10, -8] }), 0.22], [P({ hip: [32, 57], trunk: 8, ankA: [32, 12], toeA: 60, ankB: [29, 12], toeB: 60, handA: [10, -8] }), 0.22], [P({ hip: [48, 72], trunk: 8, ankA: [48, 27], toeA: 60, ankB: [45, 27], toeB: 60, handA: [10, -8] }), 0.22]] },
  "skip-height": { loop: "cycle", frames: [[P({ hip: [0, 68], trunk: 4, ankA: [14, 44], toeA: -15, ankB: [-4, 24], toeB: 55, handA: [-12, -16], handB: [16, -8] }), 0.45], [P({ hip: [0, 68], trunk: 4, ankA: [-4, 24], toeA: 55, ankB: [14, 44], toeB: -15, handA: [16, -8], handB: [-12, -16] }), 0.45]] },
  "skip-distance": { loop: "cycle", frames: [[P({ hip: [0, 62], trunk: 10, ankA: [22, 36], toeA: -15, ankB: [-18, 20], toeB: 55, handA: [-12, -16], handB: [18, -8] }), 0.45], [P({ hip: [0, 62], trunk: 10, ankA: [-18, 20], toeA: 55, ankB: [22, 36], toeB: -15, handA: [18, -8], handB: [-12, -16] }), 0.45]] },
  "triple-jump": { loop: "fade", frames: [[squat(24, -66, 32, [-14, -8]), 0.6, 0.2], [P({ hip: [14, 70], trunk: 18, ankA: [14, 38], toeA: -10, ankB: [-12, 30], toeB: 50, handA: [14, 14] }), 0.3], [P({ hip: [36, 46], trunk: 22, ankA: [36, 6], ankB: [18, 34], toeB: 10, handA: [14, -8] }), 0.3], [P({ hip: [60, 62], trunk: 20, ankB: [60, 12], ankA: [44, 40], toeA: -10, handA: [14, 10] }), 0.3], [P({ hip: [84, 44], trunk: 22, ankA: [84, 6], ankB: [82, 6], handA: [14, -6] }), 0.3, 1.0]] },
  "bound-sl": { loop: "cycle", frames: [[P({ hip: [0, 48], trunk: 18, ankA: [0, 6], ankB: [20, 34], toeB: -10, handA: [14, -4], handB: [-12, -18] }), 0.5], [P({ hip: [0, 66], trunk: 14, ankA: [-12, 30], toeA: 70, ankB: [20, 44], toeB: -10, handA: [14, -4], handB: [-12, -18] }), 0.5]] },
  "hurdle-hops": { loop: "cycle", frames: [[P({ hip: [-22, 57], trunk: 4, ankA: [-22, 12], toeA: 60, ankB: [-25, 12], toeB: 60, handA: [10, -8] }), 0.3], [P({ hip: [0, 80], trunk: 4, ankA: [0, 36], toeA: 50, ankB: [-3, 36], toeB: 50, handA: [10, -2] }), 0.28], [P({ hip: [22, 57], trunk: 4, ankA: [22, 12], toeA: 60, ankB: [19, 12], toeB: 60, handA: [10, -8] }), 0.3], [P({ hip: [0, 80], trunk: 4, ankA: [0, 36], toeA: 50, ankB: [-3, 36], toeB: 50, handA: [10, -2] }), 0.28]], props: [rect(-4, 0, 8, 22)] },
  "split-jump": { loop: "cycle", frames: [[P({ hip: [0, 32], trunk: 3, ankA: [16, 6], ankB: [-18, 13.5], toeB: 75, handA: [10, -4], handB: [-12, -14] }), 0.5], [P({ hip: [0, 72], trunk: 4, ankA: [-4, 34], ankB: [4, 34], toeA: 30, toeB: 30, handA: [12, 6], handB: [-8, 4] }), 0.3], [swap(P({ hip: [0, 32], trunk: 3, ankA: [16, 6], ankB: [-18, 13.5], toeB: 75, handA: [10, -4], handB: [-12, -14] })), 0.5]] },
  "tuck-jump": { loop: "cycle", frames: [[squat(26, -76, 30, [-12, -8]), 0.45], [P({ hip: [4, 80], trunk: 6, ankA: [26, 62], toeA: -10, ankB: [24, 60], toeB: -10, handA: [14, 8] }), 0.3], [squat(22, -60, 26, [12, -8]), 0.35]] },
  "plyo-pushup": { loop: "cycle", frames: [[{ ...bodyLine([0, 12], [84, 14]), ankA: [0, 12], toeA: 72, absA: [84, 0] }, 0.4], [{ ...bodyLine([0, 20], [88, 46]), ankA: [0, 20], toeA: 72, handA: [10, -20] }, 0.3], [{ ...bodyLine([0, 12], [84, 30]), ankA: [0, 12], toeA: 72, absA: [84, 0] }, 0.3, 0.3]] },
  /* ---------- sprint, starty, drille ---------- */
  "wall-march": { loop: "cycle", frames: [[wallLean(true), 0.6], [wallLean(false), 0.6]], props: [wallLine(46, 100)] },
  "wall-switch": { loop: "cycle", frames: [[wallLean(true), 0.25], [wallLean(false), 0.25]], props: [wallLine(46, 100)] },
  "skip-b": { loop: "cycle", frames: [[P({ hip: [0, 57], trunk: 4, ankA: [10, 32], toeA: -15, ankB: [-4, 8], toeB: 55, handA: [-12, -18], handB: [16, -10] }), 0.3], [P({ hip: [0, 57], trunk: 4, ankA: [28, 28], toeA: -20, ankB: [-4, 8], toeB: 55, handA: [-12, -18], handB: [16, -10] }), 0.3], [P({ hip: [0, 57], trunk: 4, ankA: [4, 12], toeA: 55, ankB: [-4, 8], toeB: 55, handA: [-12, -18], handB: [16, -10] }), 0.3]] },
  "run-low-dribble": { loop: "cycle", frames: [[P({ hip: [0, 57], trunk: 8, ankA: [12, 22], toeA: 40, ankB: [-8, 8], toeB: 55, handA: [12, -6], handB: [-12, -18] }), 0.2], [P({ hip: [0, 57], trunk: 8, ankA: [-8, 8], toeA: 55, ankB: [12, 22], toeB: 40, handA: [-12, -18], handB: [12, -6] }), 0.2]] },
  "run-straight-leg": { loop: "cycle", frames: [[P({ hip: [0, 56], trunk: 6, ankA: [24, 24], toeA: -15, ankB: [-6, 8], toeB: 55, handA: [12, -8], handB: [-12, -16] }), 0.3], [P({ hip: [0, 56], trunk: 6, ankA: [-6, 8], toeA: 55, ankB: [24, 24], toeB: -15, handA: [-12, -16], handB: [12, -8] }), 0.3]] },
  "run-high-knee": { loop: "cycle", frames: [[kneeUp(), 0.25], [swap(kneeUp()), 0.25]] },
  "fast-leg": { loop: "cycle", frames: [[P({ hip: [0, 57], trunk: 4, ankA: [8, 28], toeA: -10, ankB: [-4, 6], handA: [10, -8], handB: [-10, -16] }), 0.2], [P({ hip: [0, 57], trunk: 4, ankA: [-14, 12], toeA: 60, ankB: [-4, 6], handA: [10, -8], handB: [-10, -16] }), 0.2]] },
  "wicket-run": { loop: "cycle", frames: [[P({ hip: [-10, 57], trunk: 8, ankA: [4, 30], toeA: -10, ankB: [-22, 8], toeB: 55, handA: [12, -6], handB: [-12, -18] }), 0.25], [P({ hip: [-10, 57], trunk: 8, ankA: [-22, 8], toeA: 55, ankB: [4, 30], toeB: -10, handA: [-12, -18], handB: [12, -6] }), 0.25]], props: [{ t: "line", a: [-30, 0], b: [-30, 14] }, { t: "line", a: [-30, 14], b: [-22, 14] }, { t: "line", a: [-22, 14], b: [-22, 0] }, { t: "line", a: [10, 0], b: [10, 14] }, { t: "line", a: [10, 14], b: [18, 14] }, { t: "line", a: [18, 14], b: [18, 0] }] },
  "start-falling": { loop: "fade", frames: [[P({ hip: [0, 56], trunk: 2, ankA: [3, 6], ankB: [-3, 6], handA: [4, -26] }), 0.6, 0.3], [P({ hip: [14, 52], trunk: 28, ankA: [3, 6], ankB: [-3, 6], handA: [-6, -24] }), 0.45], [P({ hip: [26, 46], trunk: 40, ankA: [-14, 14], toeA: 70, ankB: [34, 30], toeB: -10, handA: [-14, -16], handB: [16, -10] }), 0.3]] },
  "start-split": { loop: "fade", frames: [[P({ hip: [-4, 40], trunk: 48, ankA: [12, 6], ankB: [-14, 8], toeB: 55, handA: [10, -24], handB: [-12, -18] }), 0.7, 0.4], [P({ hip: [6, 44], trunk: 42, ankA: [-28, 16], toeA: 72, ankB: [18, 32], toeB: -10, handA: [-12, -18], handB: [16, -8] }), 0.4]] },
  "start-prone": { loop: "fade", frames: [[P({ hip: [0, 10], trunk: 90, ankA: [-50, 10], toeA: 45, absA: [46, 8], elb: 1 }), 0.7, 0.4], [P({ hip: [-4, 38], trunk: 52, ankA: [-12, 10], ankB: [8, 22], toeB: 20, handA: [10, -18], handB: [-12, -14] }), 0.5], [P({ hip: [6, 46], trunk: 40, ankA: [-30, 16], toeA: 72, ankB: [20, 32], toeB: -10, handA: [-12, -18], handB: [16, -8] }), 0.3]] },
  "start-pushup": { loop: "fade", frames: [[{ ...bodyLine([0, 12], [84, 30]), ankA: [0, 12], toeA: 72, absA: [84, 0] }, 0.7, 0.4], [P({ hip: [0, 40], trunk: 50, ankA: [-14, 14], toeA: 72, ankB: [8, 24], toeB: 10, handA: [10, -18], handB: [-12, -14] }), 0.4], [P({ hip: [8, 46], trunk: 40, ankA: [-30, 16], toeA: 72, ankB: [20, 32], toeB: -10, handA: [-12, -18], handB: [16, -8] }), 0.3]] },
  "start-half-kneeling": { loop: "fade", frames: [[P({ hip: [0, 34], trunk: 20, ankA: [24, 6], ankB: [-26, 13.5], toeB: 75, handA: [10, -14], handB: [-10, -20] }), 0.7, 0.4], [P({ hip: [8, 46], trunk: 40, ankA: [-30, 16], toeA: 72, ankB: [22, 32], toeB: -10, handA: [-12, -18], handB: [16, -8] }), 0.4]] },
  "start-rolling": { loop: "fade", frames: [[P({ hip: [0, 56], trunk: 6, ankA: [-16, 16], toeA: 60, ankB: [14, 28], toeB: -10, handA: [12, -8], handB: [-12, -16] }), 0.4, 0.1], [runStride(24, 4), 0.3], [runStride(34, 8), 0.3]] },
  "sled-march": { loop: "cycle", frames: [[P({ hip: [4, 52], trunk: 26, ankA: [22, 30], toeA: -15, ankB: [-10, 6], handA: [14, -10], handB: [-12, -18] }), 0.8], [P({ hip: [4, 52], trunk: 26, ankA: [-10, 6], ankB: [22, 30], toeB: -15, handA: [-12, -18], handB: [14, -10] }), 0.8]], props: [{ t: "tie", from: "hip", to: [-62, 8] }, rect(-84, 0, 22, 10)] },
  "sled-sprint": { loop: "cycle", frames: [[runStride(30, 6), 0.3], [swap(runStride(30, 6)), 0.3]], props: [{ t: "tie", from: "hip", to: [-70, 8] }, rect(-92, 0, 22, 10)] },
  "partner-band": { loop: "cycle", frames: [[runStride(32, 6), 0.3], [swap(runStride(32, 6)), 0.3]], props: [{ t: "tie", from: "hip", to: [-74, 40] }, { t: "dot", at: [-74, 40], r: 2.6 }] },
  "run-upright": { loop: "cycle", frames: [[runStride(8), 0.26], [swap(runStride(8)), 0.26]] },
  "run-easy": { loop: "cycle", frames: [[P({ hip: [0, 56], trunk: 6, ankA: [-14, 14], toeA: 55, ankB: [10, 22], toeB: 20, handA: [10, -8], handB: [-10, -18] }), 0.36], [P({ hip: [0, 56], trunk: 6, ankA: [10, 22], toeA: 20, ankB: [-14, 14], toeB: 55, handA: [-10, -18], handB: [10, -8] }), 0.36]] },
  backpedal: { loop: "cycle", frames: [[P({ hip: [4, 50], trunk: 12, ankA: [-14, 8], ankB: [8, 24], toeB: 40, handA: [8, -18], handB: [-8, -20] }), 0.3], [P({ hip: [4, 50], trunk: 12, ankA: [8, 24], toeA: 40, ankB: [-14, 8], handA: [-8, -20], handB: [8, -18] }), 0.3]] },
  /* ---------- praca nad częścią ciała ---------- */
  "kneedrive-cable": { loop: "cycle", frames: [[P({ hip: [0, 55], trunk: 2, ankA: [2, 6], ankB: [-3, 6] }), 0.8], [P({ hip: [0, 55], trunk: 2, ankA: [22, 28], toeA: -10, ankB: [-3, 6] }), 0.8, 0.3]], props: tie("ankleA", [-50, 20]) },
} satisfies Record<string, Anim>;

/** Stopa nie wchodzi pod podłoże: kąt palców jest ograniczony wysokością kostki; stopa B bez kąta jest płaska (a nie dziedziczy kąta A). */
const flat = (y: number) => (Math.asin(Math.min(1, Math.max(0.05, y) / 14)) * 180) / Math.PI;
const fixToe = (toe: number | undefined, y: number): number | undefined => (toe === undefined ? undefined : y >= 14 ? toe : Math.min(toe, flat(y)));
const fixPose = (p: Pose): Pose => {
  const yB = (p.ankB ?? p.ankA)[1];
  const toeB = p.ankB ? (p.toeB ?? (p.toeA !== undefined && p.ankB[1] > p.ankA[1] + 3 ? p.toeA : undefined)) : p.toeB;
  return { ...p, toeA: fixToe(p.toeA, p.ankA[1]), toeB: p.ankB ? (toeB === undefined ? (yB < 14 ? flat(yB) : 20) : fixToe(toeB, yB)) : fixToe(p.toeB, yB) };
};
export const ANIMS_MORE = Object.fromEntries(Object.entries(RAW).map(([k, a]) => [k, { ...a, frames: (a as Anim).frames.map((f) => [fixPose(f[0]), ...f.slice(1)]) }])) as unknown as Record<keyof typeof RAW, Anim>;
export type MoreAnimKey = keyof typeof RAW;
