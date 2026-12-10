import { SOURCE_IDS } from "./sources";

/**
 * Jedno źródło prawdy dla parametrów treningowych (BallWise V2, sekcja 12). Rozdziela:
 *  E = dowód empiryczny wspiera kierunek (niekoniecznie dawkę), K = konsensus lub praktyka, P = polityka produktu do przeglądu trenera, L = wymóg prawny/licencyjny.
 * Wartości liczbowe to ustawienia startowe (P), nie limity bezpieczeństwa ani dowód skuteczności. Nie oznaczają, że silnik jest zwalidowany.
 */
export type EvidenceStatus = "E" | "K" | "P" | "L";
export interface EvidenceRule {
  id: string; version: number; status: EvidenceStatus; sourceIds: string[]; population: string; rationale: string;
  parameters: Record<string, number | string | boolean | number[]>;
  constraints?: string[]; reviewDate: string; owner: string; enabled: boolean;
}
const R = (r: Omit<EvidenceRule, "version" | "reviewDate" | "owner" | "enabled"> & Partial<EvidenceRule>): EvidenceRule => ({ version: 1, reviewDate: "2026-12-09", owner: "do przeglądu: trener przygotowania motorycznego", enabled: true, ...r });

export const RULES = {
  "strength.ranges": R({ id: "strength.ranges", status: "P", sourceIds: ["S01", "S03"], population: "zdrowi dorośli; 16–17 lat z nadzorem", rationale: "Zakres zależy od roli ćwiczenia; nie są to granice fizjologiczne.",
    parameters: { mainIntensity: [3, 5], mainVolume: [5, 8], accessoryHeavy: [6, 8], accessoryVolume: [8, 12], isolation: [12, 15], hypertrophy: [7, 12] }, constraints: ["bez % 1RM przy nieznanym 1RM"] }),
  "strength.rir": R({ id: "strength.rir", status: "P", sourceIds: ["S01", "S04"], population: "dorośli, początkujący, 16–17 lat", rationale: "Siła rośnie przy różnych RIR; bliskość upadku niepewna. Nigdy 0 RIR.",
    parameters: { adult: 2, beginnerOrYouth: 3, hypertrophyExperienced: 1 }, constraints: ["deklarowany RIR to nie pomiar", "brak serii do upadku"] }),
  "strength.rest": R({ id: "strength.rest", status: "P", sourceIds: ["S05"], population: "wytrenowani", rationale: "Dłuższe przerwy mogą sprzyjać sile.", parameters: { mainS: 150, accessoryS: 90, isolationS: 60 } }),
  "strength.progression": R({ id: "strength.progression", status: "P", sourceIds: ["S01"], population: "zdrowi dorośli", rationale: "Podwójna progresja po potwierdzonym wykonaniu; jeden parametr naraz.",
    parameters: { comparableSessions: 2, stepPctMin: 2, stepPctMax: 5 }, constraints: ["bez progresji po niewykonanej sesji", "brak danych: utrzymaj"] }),
  "strength.deload": R({ id: "strength.deload", status: "K", sourceIds: ["S06"], population: "wytrenowani", rationale: "Brak dowodu na obowiązkowy deload co 4–5 tygodni; tydzień 5 cyklu to preferencja produktu.", parameters: { cycleWeeks: 5, setCutPct: 30 }, constraints: ["opcjonalne obniżenie serii o 20–40%"] }),
  "strength.weeklySets": R({ id: "strength.weeklySets", status: "K", sourceIds: ["S01"], population: "dorośli, trening siłowy ogólnie", rationale: "Brak progu dla piłkarzy; to miękkie ostrzeżenie produktu, nie norma. Specyfikacja każe rejestrować serie wg wzorca, nie wymuszać 10 serii na grupę.", parameters: { softMaxPerPattern: 20 } }),
  "sprint.volume": R({ id: "sprint.volume", status: "P", sourceIds: ["S13", "S14"], population: "zdrowy dorosły piłkarz", rationale: "Dane sprinterów nie są normą dla piłkarza; start: 4 × 10–20 m przyspieszeń.", parameters: { beginnerFactor: 0.7, minorMaxM: 30, minorMaxSets: 4, accelRestS: 120, flyRestS: 240 } }),
  "sprint.nearMatch": R({ id: "sprint.nearMatch", status: "K", sourceIds: ["S18", "S19", "S20"], population: "zawodnicy z dużą ekspozycją meczową", rationale: "Optimum nie jest wykazane; ostrożność blisko meczu.", parameters: { md3MaxM: 20 } }),
  "plyo.start": R({ id: "plyo.start", status: "P", sourceIds: ["S15", "S16"], population: "młodzież i dorośli", rationale: "Dawka optymalna niepewna; start np. 2 × 5 prostych skoków.", parameters: { startSets: 2, startReps: 5 }, constraints: ["jedno lądowanie = dwa kontakty kończyn przy skoku obunóż"] }),
  "congestion": R({ id: "congestion", status: "P", sourceIds: ["S19", "S20", "S33"], population: "zawodnicy męscy, profesjonalni", rationale: "Heurystyka, nie ocena ryzyka.", parameters: { gapHours: 96 } }),
  "club.sameDay": R({ id: "club.sameDay", status: "P", sourceIds: ["S18", "S29"], population: "zawodnicy z treningiem klubowym", rationale: "Klub o nieznanym obciążeniu nie jest lekki; pełna sesja indywidualna łagodzona.", parameters: { easeToVariant: "light" } }),
  "hiit.configs": R({ id: "hiit.configs", status: "P", sourceIds: ["S22", "S23", "S24"], population: "zdrowy, przygotowany dorosły", rationale: "Startowe warianty do oceny trenera.", parameters: { long: "3×3 min @90–95% MAS", fifteen: "2×6 × 15/15 @100–105% MAS", thirty: "2×4 × 30/30 @95–105% MAS" }, constraints: ["bez % MAS przy nieznanym MAS", "VIFT to nie MAS"] }),
  "load.srpe": R({ id: "load.srpe", status: "E", sourceIds: ["S29", "S31"], population: "sportowcy", rationale: "sRPE = czas × RPE; nie opisuje obciążenia mechanicznego ani nie przewiduje urazów.", parameters: {}, constraints: ["brak wartości = null, nie 0", "bez ACWR w decyzjach", "bez 'bezpiecznego zakresu' i ryzyka urazu w %"] }),
  "minors": R({ id: "minors", status: "K", sourceIds: ["S02", "S30"], population: "16–17 lat", rationale: "Nadzór i technika ważniejsze niż próg wieku.", parameters: { minAge: 16 }, constraints: ["bez testów maksymalnych bez warunków", "ćwiczenia ryzykowne tylko po opanowaniu"] }),
  "jump.height": R({ id: "jump.height", status: "E", sourceIds: ["S49", "S51"], population: "CMJ z wideo", rationale: "h = g·t²/8, estymacja z czasu lotu; dokładność zależy od protokołu.", parameters: { g: 9.80665 } }),
} as const satisfies Record<string, EvidenceRule>;

export type RuleId = keyof typeof RULES;
export const rule = <K extends RuleId>(id: K): (typeof RULES)[K]["parameters"] => RULES[id].parameters;

/** Spójność rejestru: każde źródło istnieje, status jest znany. Używane w testach. */
export function validateRules(): string[] {
  const errs: string[] = [];
  for (const r of Object.values(RULES) as EvidenceRule[]) {
    for (const s of r.sourceIds) if (!SOURCE_IDS.has(s)) errs.push(`${r.id}: brak źródła ${s}`);
    if (!r.rationale || !r.population) errs.push(`${r.id}: brak uzasadnienia lub populacji`);
  }
  return errs;
}

/** Kody uzasadnień pokazywane zawodnikowi (1–2 zdania, PL/EN); bez danych wrażliwych i bez języka ryzyka urazu. */
export const REASON_CODES = {
  MATCH_CONGESTION: { pl: "Mecze są blisko siebie, więc dziś bez ciężkich dodatków.", en: "Matches are close together, so no heavy extras today." },
  CLUB_LOAD_UNKNOWN: { pl: "Dziś masz trening klubowy o nieznanym obciążeniu, więc sesja jest lżejsza.", en: "You have a club session of unknown load today, so this session is lighter." },
  RECENT_ECCENTRIC_LOAD: { pl: "Blisko meczu pomijamy nowe, ciężkie ćwiczenia ekscentryczne.", en: "Close to a match we skip new heavy eccentric work." },
  NO_VALID_MAS: { pl: "Bez aktualnego testu MAS nie podajemy tempa w % MAS.", en: "Without a current MAS test we do not give pace as % of MAS." },
  YOUTH_SUPERVISION_REQUIRED: { pl: "To ćwiczenie wymaga nadzoru i opanowania techniki, więc dajemy łatwiejszy wariant.", en: "This exercise needs supervision and technique, so we use an easier variant." },
  PROGRESSION_NOT_EARNED: { pl: "Ciężar zostaje: brak potwierdzonego wykonania w górnym zakresie.", en: "Weight stays: top-of-range performance not confirmed." },
  SAFETY_STOP: { pl: "Nowy ból, uraz lub złe samopoczucie: dziś bez treningu.", en: "New pain, injury or feeling unwell: no training today." },
  MEASUREMENT_LOW_QUALITY: { pl: "Nagranie jest zbyt słabej jakości, więc nie podajemy wyniku. Powtórz pomiar.", en: "The recording quality is too low, so no result is given. Please repeat the test." },
  CHECKIN_MISSING: { pl: "Bez check-inu pokazujemy lżejszy plan, bez maksymalnego sprintu i interwałów.", en: "Without a check-in we show a lighter plan, without max sprints and intervals." },
  RETURN_UNCLEARED: { pl: "Przerwa po kontuzji lub chorobie: bez sprintu, skoków i intensywnych interwałów, dopóki nie potwierdzi tego lekarz lub fizjoterapeuta.", en: "Break after an injury or illness: no sprinting, jumping or hard intervals until a doctor or physiotherapist clears you." },
  MATCH_WINDOW: { pl: "Dzień blisko meczu: ograniczamy sprint, skoki i ciężkie ćwiczenia nóg.", en: "Day near a match: we limit sprinting, jumps and heavy leg work." },
} as const;
/** Migawka wersji reguł w chwili generowania planu: historia zostaje odtwarzalna po zmianie reguł (V2 T34). */
export function ruleVersions(): Record<string, number> {
  return Object.fromEntries(Object.entries(RULES).map(([id, r]) => [id, r.version]));
}
export type ReasonCode = keyof typeof REASON_CODES;

/** Liczbowy parametr reguły (rzuca, gdy brak: błąd konfiguracji ma być widoczny w testach, nie w UI). */
export function rnum(id: RuleId, key: string): number {
  const v = (RULES[id].parameters as Record<string, unknown>)[key];
  if (typeof v !== "number") throw new Error(`Brak parametru ${id}.${key}`);
  return v;
}
