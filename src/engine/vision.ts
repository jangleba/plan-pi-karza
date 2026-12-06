/**
 * Wzrok i uwaga: czysta logika ćwiczeń (losowanie z ziarna, ocena, podsumowanie). Interfejs w `src/vision/`.
 * To trening uwagi i szybkości reakcji na ekranie telefonu, a nie badanie wzroku ani terapia; nie diagnozuje i niczego nie leczy.
 */
export type VisionKind = "saccade" | "pursuit" | "reaction" | "memory" | "schulte";

export interface VisionResult {
  date: string;
  kind: VisionKind;
  /** Wynik główny (jednostka zależy od ćwiczenia, patrz `VISION_INFO`). */
  score: number;
  /** Krótki opis dodatkowy, np. „mediana 540 ms · 1 błąd”. */
  detail: string;
}

export interface VisionInfo {
  kind: VisionKind;
  title: string;
  /** Co trenuje, jednym zdaniem. */
  what: string;
  /** Instrukcja ustawienia i wykonania (krótkie kroki). */
  how: string[];
  unit: string;
  /** Czy lepszy jest wyższy wynik (trafienia, punkty), czy niższy (czas). */
  higherIsBetter: boolean;
  /** Przybliżony czas jednej próby (s). */
  seconds: number;
}

export const VISION_INFO: Record<VisionKind, VisionInfo> = {
  saccade: {
    kind: "saccade", title: "Skoki wzroku", what: "Szybkie przenoszenie wzroku między punktami, jak rozglądanie się po boisku.", unit: "trafień", higherIsBetter: true, seconds: 45,
    how: ["Telefon 30–40 cm od oczu, głowa nieruchomo.", "Cel pojawia się w nowym miejscu: złap go wzrokiem i od razu dotknij.", "Masz 45 s. Dotyk obok celu to błąd."],
  },
  pursuit: {
    kind: "pursuit", title: "Śledzenie ruchu", what: "Płynne śledzenie poruszającego się obiektu bez ruchu głowy, jak piłka w grze.", unit: "poprawnych", higherIsBetter: true, seconds: 50,
    how: ["Telefon 30–40 cm od oczu, głowa nieruchomo.", "Patrz na kropkę poruszającą się po ósemce.", "Na ułamek sekundy pojawi się w niej cyfra: wskaż ją, gdy kropka zniknie."],
  },
  reaction: {
    kind: "reaction", title: "Reakcja: tak / nie", what: "Szybka reakcja na sygnał i hamowanie na sygnał zakazu.", unit: "ms", higherIsBetter: false, seconds: 50,
    how: ["Dotknij ekranu, gdy kółko będzie zielone.", "Gdy będzie czerwone, nie dotykaj.", "Liczy się szybkość i brak pomyłek."],
  },
  memory: {
    kind: "memory", title: "Pamięć układu", what: "Zapamiętanie ustawienia zawodników po jednym spojrzeniu, jak skan przed przyjęciem piłki.", unit: "poprawnych", higherIsBetter: true, seconds: 60,
    how: ["Przez 1,5 s widzisz układ na boisku.", "Potem zostają tylko koledzy bez rywali.", "Wskaż kolegę, do którego podanie było bezpieczne."],
  },
  schulte: {
    kind: "schulte", title: "Tablica uwagi", what: "Skanowanie i utrzymanie uwagi: liczby po kolei, bez błądzenia wzrokiem.", unit: "s", higherIsBetter: false, seconds: 40,
    how: ["Znajdź i dotykaj liczb od 1 do 25 po kolei.", "Patrz na środek tablicy i staraj się widzieć całość.", "Pomyłka nie zatrzymuje czasu."],
  },
};

/** Generator liczb z ziarna (mulberry32): to samo ziarno = ta sama sekwencja, więc ćwiczenia są powtarzalne w testach. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Pt { x: number; y: number }

/** Kolejne cele skoków wzroku w prostokącie 0–1: każdy co najmniej `minDist` od poprzedniego (w proporcjach obszaru). */
export function saccadeTargets(seed: number, n: number, minDist = 0.4, pad = 0.1): Pt[] {
  const r = rng(seed);
  const out: Pt[] = [];
  let prev: Pt = { x: 0.5, y: 0.5 };
  for (let i = 0; i < n; i++) {
    let p: Pt = prev;
    for (let k = 0; k < 40; k++) {
      p = { x: pad + r() * (1 - 2 * pad), y: pad + r() * (1 - 2 * pad) };
      if (Math.hypot(p.x - prev.x, p.y - prev.y) >= minDist) break;
    }
    out.push(p); prev = p;
  }
  return out;
}

/** Tablica Schulte: liczby 1…n² w losowej kolejności (n × n). */
export function schulteGrid(seed: number, n = 5): number[] {
  const r = rng(seed);
  const a = Array.from({ length: n * n }, (_, i) => i + 1);
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; }
  return a;
}

export interface ReactionTrial { go: boolean; delayMs: number }
/** Plan reakcji: `nogoShare` prób zakazu, nie więcej niż 3 takie same z rzędu, opóźnienie 0,8–1,8 s. */
export function reactionPlan(seed: number, n = 30, nogoShare = 0.25): ReactionTrial[] {
  const r = rng(seed);
  const out: ReactionTrial[] = [];
  let nogoLeft = Math.round(n * nogoShare);
  let run = 0, last: boolean | null = null;
  for (let i = 0; i < n; i++) {
    const left = n - i;
    let nogo = r() < nogoLeft / left;
    if (nogoLeft >= left) nogo = true;
    if (run >= 3 && last === !nogo) nogo = !nogo;
    if (nogo && nogoLeft === 0) nogo = false;
    if (nogo) nogoLeft--;
    run = last === !nogo ? run + 1 : 1; last = !nogo;
    out.push({ go: !nogo, delayMs: Math.round(800 + r() * 1000) });
  }
  return out;
}

export interface ReactionScore { medianMs: number | null; hits: number; misses: number; falseAlarms: number }
/** Ocena reakcji: czasy trafień (ms) na „tak”, pominięcia i dotknięcia na „nie”. */
export function scoreReaction(trials: Array<{ go: boolean; tapMs: number | null }>): ReactionScore {
  const hits = trials.filter((t) => t.go && t.tapMs !== null).map((t) => t.tapMs!);
  return {
    medianMs: hits.length ? median(hits) : null, hits: hits.length,
    misses: trials.filter((t) => t.go && t.tapMs === null).length, falseAlarms: trials.filter((t) => !t.go && t.tapMs !== null).length,
  };
}

export function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return Math.round(s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2);
}

/** Położenie kropki na ósemce (lemniskata): faza w radianach, wynik 0–1 w obu osiach. */
export function figureEight(phase: number): Pt {
  return { x: 0.5 + 0.4 * Math.sin(phase), y: 0.5 + 0.28 * Math.sin(2 * phase) };
}

/** Cyfry do pokazania w kropce i odpowiedzi do wyboru (cyfra poprawna + 3 różne, bez powtórzeń cyfr z rzędu). */
export function pursuitRounds(seed: number, n = 8): Array<{ digit: number; options: number[] }> {
  const r = rng(seed);
  const out: Array<{ digit: number; options: number[] }> = [];
  let prev = -1;
  for (let i = 0; i < n; i++) {
    let d = Math.floor(r() * 9) + 1;
    if (d === prev) d = (d % 9) + 1;
    prev = d;
    const opts = new Set<number>([d]);
    while (opts.size < 4) opts.add(Math.floor(r() * 9) + 1);
    const arr = [...opts];
    for (let k = arr.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [arr[k], arr[j]] = [arr[j]!, arr[k]!]; }
    out.push({ digit: d, options: arr });
  }
  return out;
}

export interface VisionSummary { kind: VisionKind; total: number; best: VisionResult; last: VisionResult; trend: "up" | "down" | "flat" | null }

/** Najlepszy i ostatni wynik każdego ćwiczenia oraz trend (ostatnie 3 wobec 3 poprzednich; „up” = poprawa niezależnie od kierunku skali). */
export function summarizeVision(results: VisionResult[]): VisionSummary[] {
  const out: VisionSummary[] = [];
  for (const kind of Object.keys(VISION_INFO) as VisionKind[]) {
    const rs = results.filter((r) => r.kind === kind);
    if (!rs.length) continue;
    const hi = VISION_INFO[kind].higherIsBetter;
    const best = rs.reduce((a, b) => ((hi ? b.score > a.score : b.score < a.score) ? b : a));
    let trend: VisionSummary["trend"] = null;
    if (rs.length >= 6) {
      const avg = (xs: VisionResult[]) => xs.reduce((s, x) => s + x.score, 0) / xs.length;
      const l = avg(rs.slice(-3)), b = avg(rs.slice(-6, -3));
      const delta = hi ? l - b : b - l;
      const tol = Math.abs(b) * 0.03;
      trend = delta > tol ? "up" : delta < -tol ? "down" : "flat";
    }
    out.push({ kind, total: rs.length, best, last: rs[rs.length - 1]!, trend });
  }
  return out;
}
