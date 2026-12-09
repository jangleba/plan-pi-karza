/**
 * Nazwy ćwiczeń po angielsku (zgodnie ze zleceniem) i krótkie polskie opisy ruchu (pod nazwą). Dla pozycji z notatek trenera;
 * kandydaci i uzupełnienia mają `nameEn` i `namePl` w danych. Terminologia do przeglądu trenera.
 */
export const LEGACY_NAMES: Record<string, [string, string]> = {
  "knee-iso-push": ["Knee Isometric Push", "Izometryczny docisk kolana"],
  "sl-hip-thrust-iso": ["Single-Leg Hip Thrust Isometric", "Izometria hip thrust jednonóż"],
  "sl-box-jump": ["Single-Leg Box Jump", "Skok na skrzynię jednonóż"],
  "box-jump": ["Box Jump", "Skok na skrzynię obunóż"],
  "pogo-jumps": ["Pogo Jumps", "Sprężyste podskoki na przodostopiu"],
  "hang-power-clean": ["Hang Power Clean", "Zarzut siłowy sztangi ze zwisu"],
  "kb-swing": ["Kettlebell Swing", "Wymach kettlebell z bioder"],
  "back-squat": ["Back Squat", "Przysiad ze sztangą na plecach"],
  "goblet-squat": ["Goblet Squat", "Przysiad z ciężarem przy klatce"],
  "step-up": ["Step-Up", "Wejście na podwyższenie"],
  "depth-jump-hurdle": ["Depth Jump over Hurdle", "Zeskok i wyskok nad płotek"],
  "depth-box-jump": ["Depth Box Jump", "Zeskok i wyskok na skrzynię"],
  "bench-press": ["Bench Press", "Wyciskanie sztangi leżąc"],
  "db-bench-press": ["Dumbbell Bench Press", "Wyciskanie hantli leżąc"],
  "push-up": ["Push-Up", "Pompka"],
  facepull: ["Face Pull", "Przyciąganie linki do twarzy"],
  "bb-row": ["Barbell Row", "Wiosłowanie sztangą"],
  "db-row": ["One-Arm Dumbbell Row", "Wiosłowanie hantlem jednorącz"],
  "inverted-row": ["Inverted Row", "Podciąganie w podporze poziomym"],
  "sl-straight-leg-ht": ["Single-Leg Straight-Leg Hip Thrust", "Hip thrust jednonóż z prostą nogą"],
  "glute-bridge": ["Glute Bridge", "Most biodrowy"],
  "slider-leg-curl": ["Slider Leg Curl", "Uginanie nóg na ślizgaczach"],
  "seated-sl-calf": ["Seated Single-Leg Calf Raise", "Wspięcia na palce siedząc jednonóż"],
  "banded-hip-flexion": ["Banded Hip Flexion", "Zginanie biodra z gumą"],
  "skip-przejscia": ["Skip Transitions", "Skipy – przejścia"],
  "skip-a-b-d": ["A / B / D Skips", "Drille skip A, B i D"],
  ankling: ["Ankling", "Drobne kroki z pracą stawu skokowego"],
  "resisted-first-step": ["Resisted First Step", "Pierwszy krok z oporem"],
  "resisted-sprint": ["Band-Resisted Sprint", "Sprint z oporem gumy"],
  "sprint-30": ["30 m Sprint", "Sprint na 30 m"],
  "cod-turnover": ["180° Turnover Run", "Bieg z nawrotem o 180°"],
  deceleration: ["Deceleration Run", "Hamowanie z biegu w 2–3 krokach"],
  "sl-jumps-llrr": ["Single-Leg Jumps LL-RR", "Skoki jednonóż LL-PP"],
  "heiden-jumps": ["Heiden Jumps", "Skoki z nogi na nogę w bok"],
  "curve-run": ["Curve Run", "Bieg po łuku"],
  "bw-squat": ["Bodyweight Squat", "Przysiad z masą ciała"],
  "split-squat": ["Split Squat", "Przysiad wykroczny"],
  "bulgarian-split-squat": ["Bulgarian Split Squat", "Przysiad bułgarski"],
  "assisted-pistol": ["Assisted Pistol Squat", "Przysiad jednonóż z asystą"],
  "pistol-squat": ["Pistol Squat", "Przysiad jednonóż"],
  "sl-glute-bridge": ["Single-Leg Glute Bridge", "Most biodrowy jednonóż"],
  "sl-rdl-bw": ["Single-Leg Romanian Deadlift (Bodyweight)", "Martwy ciąg jednonóż z masą ciała"],
  "nordic-assisted": ["Assisted Nordic Hamstring Curl", "Nordic z asystą"],
  "nordic-curl": ["Nordic Hamstring Curl", "Nordic – kontrolowane opadanie"],
  "incline-push-up": ["Incline Push-Up", "Pompka z dłońmi na podwyższeniu"],
  "feet-elevated-push-up": ["Feet-Elevated Push-Up", "Pompka z nogami na podwyższeniu"],
  "archer-push-up": ["Archer Push-Up", "Pompka łucznika"],
  "feet-elevated-row": ["Feet-Elevated Inverted Row", "Podciąganie poziome z nogami wyżej"],
  "archer-row": ["Archer Row", "Podciąganie poziome łucznika"],
  "squat-jump": ["Squat Jump", "Wyskok z przysiadu"],
  bounding: ["Bounding", "Długie skoki z nogi na nogę"],
  "sl-hop": ["Single-Leg Hop", "Skoki jednonóż do przodu"],
  "sl-calf-raise": ["Single-Leg Calf Raise", "Wspięcia na palce jednonóż"],
  "side-plank": ["Side Plank", "Podpór bokiem"],
  copenhagen: ["Copenhagen Plank", "Podpór boczny z nogą na ławce"],
};

/** Nazwy sesji po angielsku + polski podtytuł (prosty opis celu). */
export const SESSION_NAMES: Record<string, [string, string]> = {
  "strength-intensity": ["Strength – Intensity", "Siła, faza intensywna"],
  "strength-volume": ["Strength – Volume", "Siła, faza objętościowa"],
  "sprint-a": ["Sprint – Acceleration & COD", "Przyspieszenie i zmiana kierunku"],
  "sprint-b": ["Sprint – Speed & Curve", "Prędkość i bieg po łuku"],
  "sprint-c": ["Sprint – Reactive Starts", "Starty na sygnał i reakcja"],
  "strength-bodyweight-volume": ["Strength – Bodyweight", "Siła bez siłowni"],
  "strength-bodyweight-intensity": ["Strength – Bodyweight", "Siła bez siłowni"],
  "hyp-lower": ["Hypertrophy – Lower Body", "Masa mięśniowa, dolne partie"],
  "hyp-upper": ["Hypertrophy – Upper Body", "Masa mięśniowa, góra ciała"],
  "strength-maintenance": ["Strength – In-Season Maintenance", "Utrzymanie siły w sezonie"],
  "strength-return": ["Strength – Return to Training", "Powrót po przerwie"],
  "match-activation": ["Match Activation", "Aktywacja przed meczem"],
};
export const SESSION_KIND_EN: Record<string, string> = { strength: "Strength", run: "Running", sprint: "Sprint", technique: "Ball Technique", activation: "Activation", recovery: "Recovery" };

export function sessionName(templateId: string, fallback: string): { en: string; pl: string } {
  const base = templateId.replace(/\+hyp$/, "");
  const n = SESSION_NAMES[base];
  return n ? { en: n[0] + (templateId.endsWith("+hyp") ? " + Hypertrophy" : ""), pl: n[1] } : { en: fallback, pl: "" };
}
