import { ANIMS, type Anim } from "./anims";
import { ANIMS_EXTRA } from "./anims2";

/** Wszystkie animacje (z notatek trenera i uzupełniające). */
export const ALL_ANIMS = { ...ANIMS, ...ANIMS_EXTRA } as Record<string, Anim>;
export type AnyAnimKey = string;

/**
 * Demonstracje dla ćwiczeń z puli silnika: wariant → animacja. Przypisanie jest jawne: ten sam ruch z innym przyborem (np. gumą zamiast hantli)
 * dostaje własną animację z rekwizytem; istniejąca animacja jest użyta tylko wtedy, gdy mechanika jest identyczna (oznaczone `shared`).
 * Rysunki są robocze (reviewed = false) i czekają na przegląd trenera; ćwiczenia bez wpisu mają kartę tekstową.
 * Nie rysujemy ruchów w płaszczyźnie czołowej (boczne, przywodzenie, unoszenia w bok) – widok z boku ich nie pokazuje.
 */
export const MEDIA: Record<string, { anim: string; shared?: boolean }> = {
  "research-heel-elevated-goblet-squat": { anim: "squat-heels" },
  "ext-banded-squat": { anim: "squat-band" },
  "research-leg-press": { anim: "leg-press" },
  "research-front-foot-elevated-split-squat": { anim: "split-front-elevated" },
  "research-leg-extension": { anim: "leg-extension" },
  "research-kickstand-romanian-deadlift": { anim: "rdl-kickstand" },
  "ext-banded-romanian-deadlift": { anim: "rdl-band" },
  "research-dumbbell-romanian-deadlift": { anim: "rdl", shared: true },
  "research-lying-leg-curl": { anim: "leg-curl-prone" },
  "ext-banded-leg-curl": { anim: "leg-curl-band" },
  "research-seated-leg-curl": { anim: "leg-curl-seated" },
  "research-barbell-hip-thrust": { anim: "hip-thrust-bar" },
  "ext-banded-hip-thrust": { anim: "hip-thrust-band" },
  "ext-banded-glute-bridge": { anim: "bridge", shared: true },
  "research-glute-bridge-march": { anim: "bridge-march" },
  "research-standing-calf-raise": { anim: "calf", shared: true },
  "research-seated-calf-raise": { anim: "calf-seated" },
  "research-seated-dumbbell-calf-raise": { anim: "calf-seated" },
  "research-reverse-lunge": { anim: "reverse-lunge" },
  "research-wall-sit": { anim: "wall-sit" },
  "research-incline-dumbbell-bench-press": { anim: "bench-incline" },
  "research-dumbbell-floor-press": { anim: "floor-press" },
  "research-dumbbell-overhead-press": { anim: "press-overhead" },
  "research-half-kneeling-landmine-press": { anim: "landmine-hk" },
  "research-standing-single-arm-landmine-press": { anim: "landmine-st" },
  "research-seated-cable-row": { anim: "row-seated" },
  "ext-banded-row": { anim: "row-band" },
  "research-lat-pulldown": { anim: "pulldown" },
  "ext-banded-lat-pulldown": { anim: "pulldown-band" },
  "research-pull-up": { anim: "pull-up" },
  "research-chin-up": { anim: "chin-up" },
  "research-band-assisted-pull-up": { anim: "pull-up-band" },
  "research-assisted-pull-up": { anim: "pull-up-assist" },
  "ext-banded-face-pull": { anim: "facepull", shared: true },
  "ext-dumbbell-biceps-curl": { anim: "curl-db" },
  "ext-banded-biceps-curl": { anim: "curl-band" },
  "ext-dumbbell-triceps-extension": { anim: "triceps-overhead" },
  "ext-banded-triceps-pushdown": { anim: "pushdown" },
  "research-wall-push-up": { anim: "wall-pushup" },
  "research-front-plank": { anim: "plank-front" },
  "research-dead-bug": { anim: "dead-bug" },
  "research-bird-dog": { anim: "bird-dog" },
  "research-pallof-press": { anim: "pallof-press" },
  "research-a-march": { anim: "march-a" },
  "research-a-skip": { anim: "skip", shared: true },
  "research-half-kneeling-hip-flexor-rock": { anim: "hip-flexor-rock" },
  "research-knee-to-wall-ankle-rock": { anim: "ankle-rock" },
  "research-forward-backward-leg-swing": { anim: "leg-swing-fb" },
  "research-walking-knee-hug": { anim: "knee-hug-walk" },
};
