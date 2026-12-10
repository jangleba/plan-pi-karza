import { describe, expect, it } from "vitest";
import { assessAge } from "../../lib/age";
import { calcMas, intervalDistanceM } from "../mas";
import { jumpHeightFromFlightTime } from "../lab";
import { estimatedRM } from "../progress";
import { planWeek, phaseOf } from "../week";
import { questionFromSeed, gradeAnswer } from "../sim/quiz";
import { allItems, generateSession } from "../exercise/generate";
import { qualify } from "../exercise/qualify";
import { VARIANTS } from "../exercise/variants";
import { TEMPLATES } from "../library";
import { buildContext } from "../exercise/history";
import { emptyState } from "../exercise/history";
import { dedupeEvents, deriveMatchWindows, decideDay, topUpOffer, enforceDecision, plyoMetrics, sRpeAu, sumLoad, validateRules, RULES, REASON_CODES, ruleVersions, SOURCES_V2 } from "./index";

/** Testy akceptacyjne BallWise V2 (docs/BALLWISE-V2-SPEC.md, sekcja 15). Testy powiązane z dokumentem T01–T35; brak funkcji = `it.todo` z powodem. */
const ctx = (o: Record<string, unknown> = {}): ReturnType<typeof buildContext> => buildContext(emptyState(), { age: 25, level: "intermediate", position: "pomocnik", equipment: ["gym", "bodyweight"], weekInCycle: 1, ...o });
const base = { checkedIn: true, isClub: false } as const;

describe("V2 / P0", () => {
  it("T01 15 lat: brak dostępu do produktu", () => { expect(assessAge({ declaredAge: 15, declaredOn: "2026-12-09" }, "2026-12-09").status).not.toBe("ok"); });
  it("T02 16 lat bez opanowania: ryzykowne ćwiczenie jest zastąpione", () => { const c = ctx({ age: 16, level: "beginner" }); expect(qualify(VARIANTS["hang-power-clean"]!, c, { ignorePrefs: true }).ok).toBe(false); });
  it("T03 ostry ból lub omdlenie: blokada, bez dozwolonych ekspozycji i z komunikatem", () => {
    for (const symptom of ["pain", "severe"] as const) { const d = decideDay({ ...base, phase: "free", symptom }); expect(d.status).toBe("blocked"); expect(d.allowed).toEqual([]); expect(d.reasonCodes).toContain("SAFETY_STOP"); expect(d.messagePl).toBeTruthy(); }
    expect(decideDay({ ...base, phase: "free", symptom: "severe" }).messagePl).toContain("112");
  });
  it("T04 brak check-inu: unknown, bez maks. sprintu, HIIT, RSA, skoków i ekscentryków", () => {
    const d = decideDay({ phase: "free", checkedIn: false, isClub: false });
    expect(d.status).toBe("unknown");
    for (const e of ["max_velocity", "hiit", "rsa", "plyometric", "eccentric_lower"] as const) expect(d.allowed).not.toContain(e);
  });
  it("T05 mecz wczoraj i za 48 h: brak ciężkiego sprintu, RSA, HIIT i nowych ekscentryków", () => {
    const phase = phaseOf("2026-12-10", ["2026-12-09", "2026-12-12"]);
    expect(phase).toBe("congested");
    const d = decideDay({ ...base, phase });
    for (const e of ["max_velocity", "acceleration", "rsa", "hiit", "eccentric_lower"] as const) expect(d.allowed).not.toContain(e);
  });
  it("T07 minuty meczu = null: nie interpretujemy jako 0 ani 90", () => {
    const w = deriveMatchWindows([{ date: "2026-12-09", matchMinutes: null }], "2026-12-09");
    expect(w.minutesKnown).toBe(false);
  });
  it("T08 trening klubowy dziś (obciążenie nieznane): bez dublowania ciężkiego bodźca", () => {
    const d = decideDay({ phase: "free", checkedIn: true, isClub: true });
    for (const e of ["max_velocity", "rsa", "hiit", "eccentric_lower"] as const) expect(d.allowed).not.toContain(e);
    expect(d.reasonCodes).toContain("CLUB_LOAD_UNKNOWN");
  });
  it("T10 pominięty trening: planer przekłada sesję, ale nie dokłada objętości", () => {
    const input = { weekStart: "2026-12-07", matches: [], clubDays: [], level: "intermediate" as const, limitedGymAccess: false, season: "inseason" as const, strengthYears: 3 };
    const w0 = planWeek(input);
    const w1 = planWeek({ ...input, skippedDays: [{ date: "2026-12-08", since: "2026-12-08" }] });
    const n = (w: typeof w0) => w.days.filter((d) => d.session).length;
    expect(n(w1)).toBeLessThanOrEqual(n(w0));
  });
  it("T13 brak 1RM: nie powstaje fikcyjne % 1RM", () => { expect(estimatedRM(undefined)).toBeNull(); expect(estimatedRM({ date: "2026-01-01", kg: 100, reps: 5, completion: "partial" })).toBeNull(); });
  it("T14 MAS i dystanse interwałów", () => {
    const m = calcMas(1400, 300);
    expect(m.kmh).toBeCloseTo(16.8, 5);
    expect(intervalDistanceM(m, 100, 15)).toBe(70); expect(intervalDistanceM(m, 100, 30)).toBe(140); expect(intervalDistanceM(m, 100, 180)).toBe(840);
  });
  it("T16 MAS = 0 lub zły czas: błąd walidacji, bez NaN", () => { expect(() => calcMas(0, 300)).toThrow(RangeError); expect(() => calcMas(1400, 0)).toThrow(RangeError); expect(() => calcMas(1400, NaN)).toThrow(); });
  it("T17 sRPE: 60 min × RPE 7 = 420 AU; brak RPE = null", () => { expect(sRpeAu(60, 7)).toBe(420); expect(sRpeAu(60, undefined)).toBeNull(); expect(sRpeAu(60, null)).toBeNull(); expect(sRpeAu(0, 7)).toBeNull(); });
  it("T18 ta sama sesja w dwóch źródłach liczy się raz", () => {
    const e = { id: "x", source: "club" as const, date: "2026-12-08", durationMin: 60, sessionRPE: 7, status: "completed" as const };
    expect(dedupeEvents([e, { ...e }, { ...e, id: "y" }]).length).toBe(1);
    expect(sumLoad([e, { ...e, id: "y" }], "2026-12-09", 7).au).toBe(420);
  });
  it("T23 brak zmian obciążenia wg płci lub cyklu: silnik nie ma takich pól", () => { expect(Object.keys(decideDay({ ...base, phase: "free" }))).not.toContain("cycle"); expect(JSON.stringify(RULES)).not.toMatch(/faza cyklu|menstru/i); });
  it("T29 te same dane i wersja reguł: identyczny plan", () => {
    const t = TEMPLATES.find((x) => x.id === "strength-volume")!;
    const c = ctx(); const a = JSON.stringify(generateSession(c, t, { date: "d", deload: false })), b = JSON.stringify(generateSession(c, t, { date: "d", deload: false }));
    expect(a).toBe(b);
  });
  it("T30 plan zmieniony po nowym check-inie jest ponownie walidowany", () => {
    const t = TEMPLATES.find((x) => x.id === "sprint-b")!;
    const s = generateSession(ctx(), t, { date: "d", deload: false });
    expect(allItems(s).length).toBeGreaterThan(0);
    const cut = enforceDecision(s, decideDay({ ...base, phase: "free", symptom: "pain" }));
    expect(allItems(cut).filter((i) => ["sprint", "plyometric", "cod"].includes(i.rx.type)).length).toBe(0);
    expect(cut.omitted.some((o) => o.code === "policy")).toBe(true);
  });
  it("T31 zmiana czasu (DST): odstępy liczone w dobach UTC", () => {
    expect(deriveMatchWindows([{ date: "2026-03-30" }], "2026-03-28").hoursUntilNextMatch).toBe(48);
    expect(deriveMatchWindows([{ date: "2026-10-24" }], "2026-10-26").hoursSinceLastMatch).toBe(48);
  });
  it("T19 skok obunóż 5 razy: 5 lądowań, 10 kontaktów kończyn", () => { expect(plyoMetrics(5, 1, "two_leg")).toEqual({ landingEvents: 5, limbContacts: 10 }); expect(plyoMetrics(5, 1, "one_leg").limbContacts).toBe(5); });
  it("T20 czas lotu 0,5 s: 0,30646 m", () => { expect(jumpHeightFromFlightTime(0.5) / 100).toBeCloseTo(0.30646, 4); });
  it("T24 dwa poprawne rozwiązania scenariusza IQ: obie akceptowane", () => {
    let found = false;
    for (let seed = 1; seed < 400 && !found; seed++) {
      const q = questionFromSeed(seed);
      if (!q || q.safe.length < 2) continue;
      for (const id of q.safe.slice(0, 2)) expect(["best", "ok"]).toContain(gradeAnswer(q, id).grade);
      found = true;
    }
    expect(found).toBe(true);
  });
  it("rejestr reguł: źródła istnieją, każda reguła ma populację i uzasadnienie; kody powodów PL/EN", () => {
    expect(validateRules()).toEqual([]);
    expect(SOURCES_V2.length).toBeGreaterThan(50);
    for (const c of Object.values(REASON_CODES)) { expect(c.pl.length).toBeGreaterThan(10); expect(c.en.length).toBeGreaterThan(10); expect(c.pl + c.en).not.toMatch(/ryzyko kontuzji|zregenerowany w 100|zapobiega ACL|klinicznie zwalidowany/i); }
  });
  it("brak pseudowskaźników medycznych (ACWR, ryzyko urazu w %) w kodzie aplikacji", async () => {
    const { execSync } = await import("node:child_process");
    const out = execSync("grep -rniE 'acwr|ryzyko kontuzji|injury risk' src --include=*.ts --include=*.tsx -l || true", { encoding: "utf8" });
    expect(out.split("\n").filter((f) => f && !f.includes("acceptance.test") && !f.includes("policy/rules.ts"))).toEqual([]);
  });

  it.todo("T09 mecz przesunięty: planer przelicza przyszłość, a wykonane sesje są w historii; brak testu E2E historii");
  it.todo("T15 VIFT 18 km/h nie jest MAS: aplikacja nie ma typów VIFT/Yo-Yo (brak wymagania wdrożone)");
  it.todo("T21 niska jakość nagrania: istnieje próg pewności w detekcji skoku, brak kompletnego testu odrzucenia");
  it.todo("T22 brak normy: aplikacja nie liczy percentyli (brak funkcji)");
  it.todo("T25–T27 opiekun/płatność, autoryzacja wideo, usunięcie konta: pokryte w src/legal/db.test.ts i account-fn.test.ts (migracje lokalnie, nie na produkcji)");
  // T28: src/legal/assets.test.ts (npm run check:assets)
  it.todo("T33 klubowy trening siłowy bez danych: silnik nie przypisuje klubowi objętości, brak osobnego testu");
  it.todo("T35 tylko gumy, bez partnera: pokryte w testach sprzętu (GearPicker), bez osobnego testu V2");
});

describe("V2 T06 i T32", () => {
  const base = { phase: "MD+1" as const, checkedIn: true, isClub: false };
  it("T06: 0 minut, brak konfliktów → top-up możliwy, nie obowiązkowy", () => {
    const dec = decideDay({ ...base, phase: "free" });
    const o = topUpOffer(0, dec);
    expect(o.offered).toBe(true);
    expect(o.mandatory).toBe(false);
  });
  it("T06: brak danych o minutach (null) nie jest zerem i nie daje top-upu", () => {
    expect(topUpOffer(null, decideDay({ ...base, phase: "free" })).offered).toBe(false);
    expect(topUpOffer(undefined, decideDay({ ...base, phase: "free" })).offered).toBe(false);
  });
  it("T06: konflikt (okno meczowe) blokuje top-up", () => {
    expect(topUpOffer(0, decideDay({ ...base, phase: "MD-1" })).offered).toBe(false);
  });
  it("T32: uraz lub choroba bez zgody → brak sprintu, skoków, interwałów, wymagany przegląd", () => {
    for (const reason of ["injury", "illness"] as const) {
      const d = decideDay({ ...base, phase: "free", returnReason: reason });
      for (const e of ["acceleration", "max_velocity", "plyometric", "hiit", "rsa"] as const) expect(d.allowed).not.toContain(e);
      expect(d.reasonCodes).toContain("RETURN_UNCLEARED");
      expect(d.requiresReview).toBe(true);
    }
  });
  it("T32: zwykła przerwa nie blokuje; zgoda lekarza znosi blokadę po urazie", () => {
    expect(decideDay({ ...base, phase: "free", returnReason: "rest" }).reasonCodes).not.toContain("RETURN_UNCLEARED");
    expect(decideDay({ ...base, phase: "free", returnReason: "injury", returnCleared: true }).reasonCodes).not.toContain("RETURN_UNCLEARED");
  });
});

describe("V2 T34", () => {
  it("migawka wersji reguł jest kopią: zmiana reguły nie zmienia zapisanej historii", () => {
    const before = ruleVersions();
    const saved = { ...before };
    RULES["strength.rir"].version += 1;
    try {
      expect(saved["strength.rir"]).toBe(before["strength.rir"]);
      expect(ruleVersions()["strength.rir"]).toBe((before["strength.rir"] ?? 0) + 1);
    } finally { RULES["strength.rir"].version -= 1; }
  });
  it("wygenerowany wybór ćwiczenia zawiera wersje reguł", () => {
    const t = TEMPLATES.find((x) => x.id === "strength-volume")!;
    const sel = Object.values(generateSession(ctx(), t, { date: "d", deload: false }).selections)[0];
    expect(sel?.ruleVersions?.["strength.rir"]).toBeGreaterThan(0);
  });
});
