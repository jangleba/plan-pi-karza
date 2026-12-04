import type { FPose, FProp, FrontAnim } from "./front";

/** Animacje w widoku z przodu (płaszczyzna czołowa): ruchy, których z boku nie widać. Szkice do przeglądu trenera. */
const F = (o: FPose): FPose => o;
const rect = (x: number, y: number, w: number, h: number): FProp => ({ t: "rect", x, y, w, h });
const stand: FPose = F({ hip: [0, 55], ankL: [-8, 6], ankR: [8, 6], handL: [-4, -26], handR: [4, -26] });
const chest = { handL: [10, -10] as [number, number], handR: [-10, -10] as [number, number] };

const lungeBot = F({ hip: [12, 38], ankL: [-26, 6], ankR: [32, 6], ...chest });
const cossackBot = F({ hip: [20, 28], ankL: [-30, 6], ankR: [38, 6], ...chest });
const stepStart = F({ hip: [-4, 55], ankL: [-12, 6], ankR: [4, 6], handL: [-4, -26], handR: [4, -26] });
const stepLoad = F({ hip: [16, 58], ankL: [2, 10], ankR: [28, 24], handL: [-4, -26], handR: [4, -26] });
const stepTop = F({ hip: [24, 73], ankL: [18, 42], ankR: [28, 24], handL: [-4, -26], handR: [4, -26] });
const walk = (hx: number, l: number, r: number): FPose => F({ hip: [hx, 46], ankL: [l, 6], ankR: [r, 6], handL: [8, -14], handR: [-8, -14] });
const sw = (hx: number, y: number, l: number, r: number): FPose => F({ hip: [hx, y], ankL: [l, y > 50 ? 6 : 6], ankR: [r, 6], handL: [-8, -24], handR: [8, -24] });
const hopAt = (hx: number, y: number, ankY: number, spread: number): FPose => F({ hip: [hx, y], ankL: [hx - spread, ankY], ankR: [hx + spread, ankY], handL: [-8, -22], handR: [8, -22] });

export const ANIMS_FRONT = {
  "lateral-lunge": { view: "front", loop: "cycle", frames: [[stand, 1.0], [lungeBot, 1.1, 0.3]] },
  "lateral-lunge-hold": { view: "front", loop: "cycle", frames: [[lungeBot, 1.2], [{ ...lungeBot, hip: [12, 37.5] }, 1.2]] },
  "cossack-squat": { view: "front", loop: "cycle", frames: [[stand, 1.2], [cossackBot, 1.5, 0.4]] },
  "lateral-step-up": { view: "front", loop: "cycle", frames: [[stepStart, 0.9], [stepLoad, 0.7], [stepTop, 0.8, 0.3]], props: [rect(12, 0, 32, 18)] },
  "lateral-band-walk": { view: "front", loop: "fade", frames: [[walk(0, -14, 14), 0.5], [walk(6, -14, 28), 0.6], [walk(6, 0, 28), 0.6, 0.3]], props: [{ t: "link", a: "kneeL", b: "kneeR" }] },
  "lateral-raise": { view: "front", loop: "cycle", frames: [[F({ hip: [0, 55], ankL: [-8, 6], ankR: [8, 6], handL: [-4, -26], handR: [4, -26] }), 1.3], [F({ hip: [0, 55], ankL: [-8, 6], ankR: [8, 6], handL: [-28, -4], handR: [28, -4] }), 0.9, 0.3]], props: [{ t: "plate", at: "wristL" }, { t: "plate", at: "wristR" }] },
  "band-pull-apart": { view: "front", loop: "cycle", frames: [[F({ ...stand, absL: [-3, 90], absR: [3, 90] }), 0.9], [F({ ...stand, absL: [-38, 90], absR: [38, 90] }), 0.9, 0.4]], props: [{ t: "link", a: "wristL", b: "wristR" }] },
  "wall-slide": { view: "front", loop: "cycle", frames: [[F({ ...stand, handL: [-12, 16], handR: [12, 16] }), 1.4], [F({ ...stand, handL: [-14, 27], handR: [14, 27] }), 1.4, 0.4]] },
  "side-leg-swing": { view: "front", loop: "cycle", frames: [[F({ hip: [0, 55], ankL: [-8, 6], ankR: [38, 17.5], handL: [-14, -22], handR: [14, -22] }), 0.9], [F({ hip: [0, 55], ankL: [-8, 6], ankR: [-24, 17.5], handL: [-14, -22], handR: [14, -22] }), 0.9]] },
  "cable-adduction": {
    view: "front", loop: "cycle",
    frames: [[F({ hip: [0, 55], ankL: [-8, 6], ankR: [28, 10], handL: [-10, -15], handR: [10, -15] }), 1.1], [F({ hip: [0, 55], ankL: [-8, 6], ankR: [-10, 12], handL: [-10, -15], handR: [10, -15] }), 1.1, 0.4]],
    props: [{ t: "link", a: "ankleR", b: [84, 10] }, { t: "dot", at: [84, 10], r: 2.6 }],
  },
  "lateral-weight-shift": { view: "front", loop: "cycle", frames: [[F({ hip: [-14, 34], ankL: [-30, 6], ankR: [30, 6], ...chest }), 1.4], [F({ hip: [14, 34], ankL: [-30, 6], ankR: [30, 6], ...chest }), 1.4]] },
  "lateral-line-hops": { view: "front", loop: "cycle", frames: [[hopAt(-14, 53, 6, 5), 0.2], [hopAt(0, 63, 16, 5), 0.18], [hopAt(14, 53, 6, 5), 0.2], [hopAt(0, 63, 16, 5), 0.18]], props: [rect(-1, 0, 2, 3)] },
  "lateral-hurdle-hops": { view: "front", loop: "cycle", frames: [[hopAt(-16, 53, 6, 5), 0.3], [hopAt(0, 76, 28, 5), 0.25], [hopAt(16, 53, 6, 5), 0.3], [hopAt(0, 76, 28, 5), 0.25]], props: [rect(-2, 0, 4, 14)] },
  "lateral-pogo": { view: "front", loop: "cycle", frames: [[hopAt(-6, 56, 6, 5), 0.16], [hopAt(0, 62, 14, 5), 0.14], [hopAt(6, 56, 6, 5), 0.16], [hopAt(0, 62, 14, 5), 0.14]] },
  "lateral-bound-stick": {
    view: "front", loop: "fade",
    frames: [
      [F({ hip: [-14, 55], ankL: [-14, 6], ankR: [-2, 20], handL: [-12, -18], handR: [12, -18] }), 0.5, 0.2],
      [F({ hip: [-16, 45], ankL: [-18, 6], ankR: [-2, 22], handL: [-14, -10], handR: [10, -22] }), 0.4],
      [F({ hip: [4, 62], ankL: [-12, 30], ankR: [18, 27], handL: [-16, -14], handR: [16, -14] }), 0.3],
      [F({ hip: [26, 46], ankL: [12, 30], ankR: [30, 6], handL: [-14, -14], handR: [14, -14] }), 0.3, 1.0],
    ],
  },
} satisfies Record<string, FrontAnim>;
export type FrontAnimKey = keyof typeof ANIMS_FRONT;
