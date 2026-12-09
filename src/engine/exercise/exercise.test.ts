import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import compact from "./data/research-catalog.compact.json";
import { CANDIDATES, RESEARCH, SOURCES, SOURCE_TAGS, catalogReport, expandCatalog, validateCatalog } from "./catalog";
import { TEMPLATES } from "../library";
import { bodyweightTemplate } from "../bodyweight";
import { adaptPlanned } from "./adaptPlan";
import { applyExerciseChange, previewExerciseChange, swapCandidates } from "./change";
import { allItems, generateSession, getEligibleExercises, slotFor, toBlocks } from "./generate";
import { applyUnlocks, selfConfirmable, consumeSkips, emptyState, buildContext, lastLoad, migrateWeightLog, recordExerciseOutcome, setCompetences, declare } from "./history";
import { pctOfMss, reached95OfMss } from "./measure";
import { suggestProgression } from "./progression";
import { qualify } from "./qualify";
import { replayOps } from "./planStore";
import { SWAPS, validateSwaps } from "./swaps";
import { LEGACY_VARIANTS, PUBLISHED_RESEARCH, VARIANTS } from "./variants";
import { validateSessionAndWeek } from "./week";
import { GEAR } from "./gear";
import { GOAL_TEMPLATES, MATCH_ACTIVATION, pickStrengthTemplate, withWarmup } from "./templates";
import { formatRx, prescribe } from "./rx";
import type { AthleteContext, ExerciseVariant } from "./types";

const canon = (x: unknown): unknown => Array.isArray(x) ? x.map(canon) : x && typeof x === "object" ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, canon((x as Record<string, unknown>)[k])])) : x;
const OK_CHECK = { recovery: 3, feeling: 3, less: false } as const;
const intensity = TEMPLATES.find((t) => t.id === "strength-intensity")!;

const ctx0 = (o: Partial<AthleteContext> = {}): AthleteContext => ({
  age: 16, level: "beginner", equipment: ["gym", "bodyweight"], declared: { equipment: [], environment: [], people: [] },
  competences: {}, qualifiedSupervision: false, familiarVariants: [], prefs: {}, seed: "s1", weekInCycle: 3, strict: true, ...o,
});
/** Zawodnik, który potwierdził wszystko i zadeklarował cały sprzęt – do testów ścieżek zaawansowanych. */
function fullCtx(o: Partial<AthleteContext> = {}): AthleteContext {
  const comps: AthleteContext["competences"] = {};
  const eq = new Set<string>(); const env = new Set<string>();
  for (const v of Object.values(VARIANTS)) {
    for (const p of v.prerequisites) comps[p] = { source: p.startsWith("qualified_instruction") ? "coach_assessed" : "self_assessed", date: "2026-11-01" };
    for (const s of v.setupOptions) { s.equipmentAllOf.forEach((x) => eq.add(x)); s.environmentAllOf.forEach((x) => env.add(x)); }
  }
  return ctx0({ age: 25, level: "advanced", equipment: ["gym", "field", "bodyweight"], competences: comps, qualifiedSupervision: true, declared: { equipment: [...eq], environment: [...env], people: [] }, ...o });
}

describe("katalog badawczy", () => {
  it("237 kandydatów z poprawną sumą kontrolną i podziałem na moduły", () => {
    const rows = expandCatalog();
    expect(rows).toHaveLength(237);
    const sha = createHash("sha256").update(JSON.stringify(canon(rows))).digest("hex");
    expect(sha).toBe((compact as { expandedRecordsSha256: string }).expandedRecordsSha256);
    const r = catalogReport();
    expect(r.byModule).toEqual({ gym: 119, ballistic: 18, plyometric: 24, sprint: 31, deceleration_cod: 16, conditioning: 9, dynamic_mobility: 20 });
    expect(r.baseRecords).toBe(155);
    expect(r.variants).toBe(82);
  });
  it("wszystkie odwołania istnieją, variantOf bez cykli, wszyscy to kandydaci bez autopublikacji", () => {
    expect(validateCatalog()).toEqual([]);
    for (const r of RESEARCH) { expect(r.reviewStatus).toBe("research_candidate"); expect(r.autoPublish).toBe(false); }
  });
  it("rejestr: 24 źródła, mapa tagów wskazuje istniejące źródła", () => {
    expect(SOURCES).toHaveLength(24);
    const ids = new Set(SOURCES.map((s) => s.id));
    for (const list of Object.values(SOURCE_TAGS)) for (const id of list) expect(ids.has(id)).toBe(true);
  });
  it("kandydaci nie wchodzą do puli produkcyjnej i nie przechodzą kwalifikacji", () => {
    for (const id of Object.keys(CANDIDATES)) expect(VARIANTS[id]).toBeUndefined();
    expect(Object.keys(CANDIDATES).every((id) => !!RESEARCH.find((r) => r.id === id))).toBe(true);
    expect(qualify(CANDIDATES["research-goblet-squat"]!, fullCtx())).toMatchObject({ ok: false, code: "not_published" });
    const slot = { id: "t", fn: "squat_main", role: "main_stimulus" as const, preferred: ["back-squat"] };
    const e = getEligibleExercises(fullCtx(), slot, { ...VARIANTS, ...CANDIDATES });
    expect(e.eligible.every((v) => !!VARIANTS[v.id] || !v.id.startsWith("research-"))).toBe(true);
    expect(e.eligible.map((v) => v.id)).not.toContain("research-barbell-back-squat"); // scalony duplikat zostaje kandydatem
  });
  it("mapowanie legacy → badawcze wskazuje istniejące rekordy; zbiorcze skip A/B/D nie jest scalone", () => {
    const rep = catalogReport();
    const ids = new Set(RESEARCH.map((r) => r.id));
    for (const m of rep.mergedDuplicates) expect(ids.has(m.researchId)).toBe(true);
    expect(new Set(rep.mergedDuplicates.map((m) => m.researchId)).size).toBe(rep.mergedDuplicates.length); // brak scalania dwóch ruchów w jednego kandydata
    expect(rep.legacyWithoutCandidate).toContain("skip-a-b-d");
    expect(rep.mergedDuplicates.map((m) => m.legacyId)).not.toContain("copenhagen");
  });
});

describe("pula produkcyjna", () => {
  it("pula: 55 pozycji trenera + 204 dopuszczonych kandydatów (z mobilnością) + 16 uzupełnień, wszystkie z treścią; kandydaci bez treści nie wchodzą", () => {
    expect(Object.keys(LEGACY_VARIANTS)).toHaveLength(55);
    expect(PUBLISHED_RESEARCH).toHaveLength(204);
    expect(Object.keys(VARIANTS)).toHaveLength(275);
    for (const v of Object.values(VARIANTS)) { expect(v.contentStatus, v.id).toBe("complete"); expect(v.instructionsPl.length, v.id).toBeGreaterThan(0); expect(v.functions.length, v.id).toBeGreaterThan(0); }
    for (const v of PUBLISHED_RESEARCH) { expect(v.reviewStatus).toBe("reviewed"); expect(v.media).toBeUndefined(); } // przygotowane do przeglądu trenera; bez cudzych animacji
    expect(validateSwaps(VARIANTS)).toEqual([]);
  });
  it("Nordic/RDL/bridge nie są zamiennikami równoważnymi", () => {
    const eqPairs = SWAPS.filter((s) => s.scope === "equivalent_for_slot");
    for (const [a, b] of [["nordic-curl", "sl-rdl-bw"], ["slider-leg-curl", "glute-bridge"], ["nordic-assisted", "glute-bridge"]]) expect(eqPairs.some((s) => s.from === a && s.to === b)).toBe(false);
  });
});

describe("kwalifikacja", () => {
  it("16-latek bez potwierdzonej kompetencji nie dostaje zadania, które jej wymaga; 18. urodziny tego nie zmieniają", () => {
    const sq = VARIANTS["back-squat"]!;
    expect(qualify(sq, ctx0({ age: 16 }))).toMatchObject({ ok: false, code: "missing_prerequisite" });
    expect(qualify(sq, ctx0({ age: 18 }))).toMatchObject({ ok: false, code: "missing_prerequisite" });
    const withComp = ctx0({ competences: setCompetences({ ...emptyState() }, ["learned_squat_pattern", "learned_barbell_setup"], "self_assessed", "2026-11-01").competences });
    expect(qualify(sq, withComp)).toEqual({ ok: true });
  });
  it("setupOptions: jedna pełna konfiguracja wystarcza, partner nie jest sprzętem", () => {
    const base = VARIANTS["goblet-squat"]!;
    const v: ExerciseVariant = { ...base, prerequisites: [], setupOptions: [
      { equipmentAllOf: ["dumbbell", "heel_wedge"], environmentAllOf: [], people: [] },
      { equipmentAllOf: ["kettlebell"], environmentAllOf: [], people: [] },
      { equipmentAllOf: ["band"], environmentAllOf: [], people: ["trained_anchoring_partner"] },
    ] };
    const c = (eq: string[], people: string[] = []) => ctx0({ equipment: ["bodyweight"], declared: { equipment: eq, environment: [], people } });
    expect(qualify(v, c(["dumbbell"]))).toMatchObject({ ok: false, code: "no_setup" });
    expect(qualify(v, c(["kettlebell"]))).toEqual({ ok: true });
    expect(qualify(v, c(["dumbbell", "heel_wedge"]))).toEqual({ ok: true });
    expect(qualify(v, c(["band", "trained_anchoring_partner"]))).toMatchObject({ ok: false, code: "no_setup" }); // partner zadeklarowany jako sprzęt nie liczy się
    expect(qualify(v, c(["band"], ["trained_anchoring_partner"]))).toEqual({ ok: true });
  });
  it("nadzór: qualified_required wymaga bieżącego nadzoru i przeszkolenia, a nie samooceny", () => {
    const clean = VARIANTS["hang-power-clean"]!;
    expect(qualify(clean, fullCtx({ qualifiedSupervision: false }))).toMatchObject({ ok: false, code: "supervision_required" });
    const self = fullCtx();
    for (const p of clean.prerequisites) self.competences[p] = { source: "self_assessed", date: "2026-11-01" };
    expect(qualify(clean, self)).toMatchObject({ ok: false, code: "missing_prerequisite" });
    expect(qualify(clean, fullCtx())).toEqual({ ok: true });
  });
  it("wiek poniżej minimum jest odrzucany", () => {
    expect(qualify({ ...VARIANTS["push-up"]!, minimumAge: 18, prerequisites: [] }, ctx0({ age: 16 }))).toMatchObject({ ok: false, code: "age" });
  });
});

describe("generowanie", () => {
  it("początkujący bez danych: pominięcia z powodem i bez powrotu do ruchu niespełniającego wymagań", () => {
    const s = generateSession(ctx0(), intensity, { date: "2026-11-24", deload: false });
    const ids = allItems(s).map((i) => i.variantId);
    expect(ids).not.toContain("back-squat");
    expect(ids).not.toContain("hang-power-clean");
    const sq = allItems(s).find((i) => i.slot.fn === "squat_main");
    expect(sq?.variantId).toBe("goblet-squat"); // sztanga odpada (wysokie ryzyko), wchodzi najbliższy dopuszczony wariant
    expect(sq?.soft).toContain("learned_squat_pattern"); // niskie ryzyko: w planie z prośbą o potwierdzenie
    expect(s.selections[sq!.selectionId]!.rejected.some((r) => r.variantId === "back-squat" && r.code === "missing_prerequisite")).toBe(true);
    const o = s.omitted.find((x) => x.plannedVariantId === "hang-power-clean")!;
    expect(o.code).toBe("supervision_required");
    expect(o.unlock?.kind).toBe("supervision");
    for (const i of allItems(s)) expect(qualify(VARIANTS[i.variantId]!, ctx0()).ok).toBe(true);
    for (const id of ["back-squat", "bench-press", "kb-swing"]) expect(qualify(VARIANTS[id]!, ctx0()).ok).toBe(false); // wysokie ryzyko: blokada
  });
  it("zamiennik z fallbacku dostaje nową receptę (nie tekst z back squat)", () => {
    const c = ctx0({ competences: setCompetences(emptyState(), ["learned_squat_pattern"], "self_assessed", "2026-11-01").competences });
    const s = generateSession(c, intensity, { date: "2026-11-24", deload: false });
    const sq = allItems(s).find((i) => i.slot.fn === "squat_main")!;
    expect(sq.variantId).toBe("goblet-squat");
    expect(s.selections[sq.selectionId]!.code).toBe("fallback");
    expect(sq.note).toBeUndefined();
    expect(sq.rx.type === "strength" && sq.rx.load.pctRM).toBeFalsy();
  });
  it("pełny profil dostaje szablon trenera bez zmian dawki", () => {
    const s = generateSession(fullCtx(), intensity, { date: "2026-11-24", deload: false });
    const blocks = toBlocks(s);
    const squat = blocks.flatMap((b) => b.items).find((i) => i.exerciseId === "back-squat")!;
    expect(squat.sets).toBe(4);
    expect(squat.reps).toBe("2");
    expect(squat.note).toBe("tempo 4-1-x");
    expect(s.omitted.map((o) => o.code)).not.toContain("missing_prerequisite");
  });
  it("odtwarzalność: to samo ziarno = ten sam plan, główne zadanie stabilne przy innym ziarnie", () => {
    const a = generateSession(fullCtx({ seed: "A" }), intensity, { date: "d", deload: false });
    const a2 = generateSession(fullCtx({ seed: "A" }), intensity, { date: "d", deload: false });
    const b = generateSession(fullCtx({ seed: "B" }), intensity, { date: "d", deload: false });
    expect(a2).toEqual(a);
    const mains = (s: typeof a) => allItems(s).filter((i) => i.slot.role === "main_stimulus").map((i) => i.variantId);
    expect(mains(b)).toEqual(mains(a));
  });
  it("sloty drabinki bez siłowni schodzą w dół po szczeblach, gdy szczebel wymaga nadzoru", () => {
    const t = bodyweightTemplate("advanced", "intensity");
    const c = ctx0({ age: 20, level: "advanced", equipment: ["bodyweight"], competences: fullCtx().competences });
    const s = generateSession(c, t, { date: "d", deload: false });
    const hinge = allItems(s).find((i) => i.slot.fn === "posterior_chain");
    expect(hinge && ["sl-rdl-bw", "sl-glute-bridge", "glute-bridge"]).toContain(hinge!.variantId);
    expect(slotFor(t, 3, 0, t.blocks[3]!.items[0]!)!.preferred[0]).toBe("nordic-curl");
  });
});

describe("pełna sesja po jednym potwierdzeniu", () => {
  const run = (t: (typeof TEMPLATES)[number], equipment: AthleteContext["equipment"]) => {
    let st = emptyState();
    const mk = () => generateSession(buildContext(st, { age: 16, level: "beginner", equipment, weekInCycle: 3, strict: true }), t, { date: "d", deload: false });
    const before = allItems(mk()).length;
    for (let i = 0; i < 4; i++) { const s = mk(); const us = selfConfirmable(s.omitted.map((o) => o.unlock)); if (!us.length) break; st = applyUnlocks(st, us, "d"); }
    const after = mk();
    return { before, after, total: t.blocks.reduce((a, b) => a + b.items.length, 0), st };
  };
  it("siła: po potwierdzeniu zostają tylko pozycje wymagające nadzoru", () => {
    const r = run(intensity, ["gym", "bodyweight"]);
    expect(r.after.omitted.map((o) => o.code).every((c) => c === "supervision_required")).toBe(true);
    expect(allItems(r.after).length).toBeGreaterThanOrEqual(r.total - 2);
    expect(r.before).toBeLessThanOrEqual(allItems(r.after).length); // uzupełnienie dopełnia sesję także przed potwierdzeniem
    expect(Object.values(r.st.competences).every((c) => c.source === "self_assessed")).toBe(true); // nic nie jest oceną trenera
  });
  it("sprint działa na boisku domyślnym (miejsce i stożki w bazie) po potwierdzeniu opanowania", () => {
    const sp = TEMPLATES.find((t) => t.id === "sprint-a")!;
    const r = run(sp, ["bodyweight"]);
    expect(allItems(r.after).length).toBeGreaterThanOrEqual(r.total - 2);
    expect(r.after.omitted.every((o) => o.code === "no_setup")).toBe(true); // opór z gumą wymaga zadeklarowanego sprzętu
  });
});

describe("adaptacja i zmiany – ta sama kwalifikacja", () => {
  it("mocne zmęczenie: lżejsza alternatywa tylko równoważna, kwalifikowana i z nową receptą; bez niej pozycja jest pominięta", () => {
    const full = generateSession(fullCtx(), intensity, { date: "d", deload: false });
    const heavy = adaptPlanned(full, { recovery: 1, feeling: 1, less: false }, false, fullCtx(), "intensity");
    const ids = allItems(heavy).map((i) => i.variantId);
    expect(ids).not.toContain("hang-power-clean");
    expect(ids).toContain("kb-swing");
    const kb = allItems(heavy).find((i) => i.variantId === "kb-swing")!;
    expect(kb.rx.type).toBe("strength");
    expect(kb.rx.text).toBeUndefined();
    // zawodnik bez kb-swing w puli (brak kettlebell): pominięcie z powodem, nie powrót do zarzutu
    const noKb = fullCtx({ declared: { equipment: [], environment: [], people: [] }, equipment: ["bodyweight"] });
    const s2 = adaptPlanned(generateSession(fullCtx(), intensity, { date: "d", deload: false }), { recovery: 1, feeling: 1, less: false }, false, noKb);
    expect(allItems(s2).map((i) => i.variantId)).not.toContain("hang-power-clean");
  });
  it("zamiana równoważna: nowa recepta, wersja planu rośnie, przeterminowany podgląd jest odrzucany", () => {
    const c = fullCtx();
    const s = generateSession(c, intensity, { date: "d", deload: false });
    const sq = allItems(s).find((i) => i.variantId === "back-squat")!;
    const op = { kind: "swap", itemId: sq.itemId, toVariantId: "goblet-squat" } as const;
    const p = previewExerciseChange(s, op, c);
    expect(p).toMatchObject({ ok: true, scope: "equivalent_for_slot", requiresAck: false });
    const r = applyExerciseChange(p, s, c);
    expect(r.ok && r.session.version).toBe(2);
    const swapped = r.ok ? allItems(r.session).find((i) => i.itemId === sq.itemId)! : null;
    expect(swapped?.variantId).toBe("goblet-squat");
    expect(swapped?.rx.text).toBeUndefined();
    expect(swapped?.note).toBeUndefined();
    if (r.ok) expect(applyExerciseChange(p, r.session, c)).toMatchObject({ ok: false, code: "stale" });
  });
  it("Nordic → RDL: rozpoznana zmiana bodźca, wymaga potwierdzenia, bez etykiety zamiany równoważnej", () => {
    const c = fullCtx();
    const t = bodyweightTemplate("advanced", "intensity");
    const s = generateSession(c, t, { date: "d", deload: false });
    const nordic = allItems(s).find((i) => i.variantId === "nordic-curl")!;
    const p = previewExerciseChange(s, { kind: "swap", itemId: nordic.itemId, toVariantId: "sl-rdl-bw" }, c);
    expect(p.scope).toBe("changes_stimulus");
    expect(p.requiresAck).toBe(true);
    expect(applyExerciseChange(p, s, c)).toMatchObject({ ok: false, code: "needs_ack" });
    expect(applyExerciseChange(p, s, c, { ack: true }).ok).toBe(true);
  });
  it("ręczna zamiana na niekwalifikowane ćwiczenie jest odrzucona tą samą regułą", () => {
    const c = ctx0({ competences: setCompetences(emptyState(), ["learned_squat_pattern"], "self_assessed", "d").competences });
    const s = generateSession(fullCtx(), intensity, { date: "d", deload: false });
    const clean = allItems(s).find((i) => i.variantId === "hang-power-clean")!;
    const p = previewExerciseChange(s, { kind: "swap", itemId: clean.itemId, toVariantId: "kb-swing" }, c);
    expect(p.ok).toBe(false);
    expect(p.reasons[0]!.code).toBe("missing_prerequisite");
    expect(swapCandidates(s, clean.itemId, c).find((x) => x.variant.id === "kb-swing")!.q.ok).toBe(false);
  });
  it("usunięcie głównego ćwiczenia oznacza utratę celu i zachowuje informację o pominiętym", () => {
    const c = fullCtx();
    const s = generateSession(c, intensity, { date: "d", deload: false });
    const sq = allItems(s).find((i) => i.variantId === "back-squat")!;
    const p = previewExerciseChange(s, { kind: "remove", itemId: sq.itemId }, c);
    expect(p.warnings.length).toBeGreaterThan(0);
    expect(p.result!.omitted.some((o) => o.code === "removed_by_user" && o.plannedVariantId === "back-squat")).toBe(true);
  });
  it("dodanie sprawdza czas z odpoczynkiem", () => {
    const c = fullCtx({ minutesAvailable: 10 });
    const s = generateSession(c, intensity, { date: "d", deload: false });
    const p = previewExerciseChange(s, { kind: "add", variantId: "push-up" }, c);
    expect(p.ok).toBe(false);
    expect(p.reasons[0]!.code).toBe("time_exceeded");
    const big = fullCtx({ minutesAvailable: 240 });
    expect(previewExerciseChange(s, { kind: "add", variantId: "push-up" }, big).ok).toBe(true);
  });
  it("operacje zapisane odtwarzają się deterministycznie, a niekwalifikowane są pomijane", () => {
    const c = fullCtx();
    const s = generateSession(c, intensity, { date: "d", deload: false });
    const clean = allItems(s).find((i) => i.variantId === "hang-power-clean")!;
    const ops = [{ op: { kind: "swap", itemId: clean.itemId, toVariantId: "kb-swing" } as const }];
    expect(allItems(replayOps(s, ops, c).session).some((i) => i.variantId === "kb-swing")).toBe(true);
    const weak = ctx0();
    expect(replayOps(s, ops, weak).applied).toHaveLength(0);
  });
});

describe("historia, preferencje i progresja", () => {
  it("swap/skip zmienia kolejne generowanie, a skip wygasa po zużyciu", () => {
    let st = emptyState();
    st = recordExerciseOutcome(st, { sessionId: "x", exerciseId: "back-squat", variantVersion: 1, date: "2026-11-20", planned: null, loadConvention: "total_kg", completion: "all", choice: "swap", source: "plan" });
    const c = fullCtx({ prefs: st.prefs });
    const s = generateSession(c, intensity, { date: "d", deload: false });
    expect(allItems(s).map((i) => i.variantId)).not.toContain("back-squat");
    expect(allItems(s).find((i) => i.slot.fn === "squat_main")?.variantId).toBe("goblet-squat");
    let st2 = recordExerciseOutcome(emptyState(), { sessionId: "x", exerciseId: "facepull", variantVersion: 1, date: "d", planned: null, loadConvention: "machine_setting", choice: "skip", source: "plan" });
    const sk = generateSession(fullCtx({ prefs: st2.prefs }), intensity, { date: "d2", deload: false });
    expect(allItems(sk).map((i) => i.variantId)).not.toContain("facepull");
    expect(sk.omitted.find((o) => o.code === "skip_next")).toBeTruthy();
    st2 = consumeSkips(st2, ["facepull"]);
    expect(allItems(generateSession(fullCtx({ prefs: st2.prefs }), intensity, { date: "d3", deload: false })).map((i) => i.variantId)).toContain("facepull");
  });
  it("migracja starych wpisów nie zmyśla powtórzeń ani konwencji kg", () => {
    const ev = migrateWeightLog({ "back-squat": { kg: 100, reps: 5, date: "2026-11-01", completion: "all" } });
    expect(ev[0]!.performed).toEqual({ kg: 100 });
    expect(ev[0]!.performed?.reps).toBeUndefined();
    expect(ev[0]!.loadConvention).toBe("unknown");
  });
  it("historia kg jest rozdzielona według konwencji i wersji wariantu", () => {
    let st = emptyState();
    st = recordExerciseOutcome(st, { sessionId: "a", exerciseId: "db-bench-press", variantVersion: 1, date: "d1", planned: null, performed: { kg: 30 }, loadConvention: "per_dumbbell_kg", source: "plan" });
    expect(lastLoad(st, "db-bench-press", "per_dumbbell_kg")).toBe(30);
    expect(lastLoad(st, "db-bench-press", "total_kg")).toBeNull();
    expect(lastLoad(st, "db-bench-press", "per_dumbbell_kg", 2)).toBeNull();
  });
  it("progresja: nieznana konwencja i brak potwierdzenia blokują wzrost; pełne wykonanie dopuszcza ostrożną propozycję z wyborem", () => {
    const mk = (completion: "all" | "partial" | "stopped" | undefined, convention: "total_kg" | "unknown") => recordExerciseOutcome(emptyState(), { sessionId: "a", exerciseId: "back-squat", variantVersion: 1, date: "d", planned: null, performed: { kg: 100 }, loadConvention: convention, ...(completion ? { completion } : {}), source: "plan" });
    const ctx = { strain: "none" as const, deload: false };
    expect(suggestProgression(mk("all", "unknown"), "back-squat", ctx).options).not.toContain("raise");
    for (const c of [undefined, "partial", "stopped"] as const) expect(suggestProgression(mk(c, "total_kg"), "back-squat", ctx).options).not.toContain("raise");
    // V2: po jednym wykonaniu ciężar zostaje, po dwóch porównywalnych pada propozycja
    expect(suggestProgression(mk("all", "total_kg"), "back-squat", ctx).options).not.toContain("raise");
    const two = recordExerciseOutcome(mk("all", "total_kg"), { sessionId: "b", exerciseId: "back-squat", variantVersion: 1, date: "e", planned: null, performed: { kg: 100 }, loadConvention: "total_kg", completion: "all", source: "plan" });
    const up = suggestProgression(two, "back-squat", ctx);
    expect(up.axis).toBe("load");
    expect(up.options).toEqual(expect.arrayContaining(["raise", "stay", "lower", "swap", "skip"]));
    expect(suggestProgression(two, "back-squat", { strain: "none", deload: true }).options).not.toContain("raise");
    const diff = recordExerciseOutcome(mk("all", "total_kg"), { sessionId: "b", exerciseId: "back-squat", variantVersion: 1, date: "e", planned: null, performed: { kg: 105 }, loadConvention: "total_kg", completion: "all", source: "plan" });
    expect(suggestProgression(diff, "back-squat", ctx).options).not.toContain("raise"); // różny ciężar = niewspółmierne wykonania
  });
  it("kompetencja z potwierdzonego wykonania w aplikacji pochodzi z `grants`", () => {
    const st = recordExerciseOutcome(emptyState(), { sessionId: "a", exerciseId: "box-jump", variantVersion: 1, date: "d", planned: null, loadConvention: "bodyweight", completion: "all", source: "plan" });
    expect(st.competences["familiar_box_jump"]?.source).toBe("performed_in_app");
  });
});

describe("tydzień, ekspozycje i pomiary", () => {
  it("najwyżej dwie sesje dziennie łącznie z klubem; sprint osobno od siłowni; klub = jakość nieznana", () => {
    const c = fullCtx();
    const gym = generateSession(c, intensity, { date: "2026-11-24", deload: false });
    const sprint = generateSession(c, TEMPLATES.find((t) => t.id === "sprint-a")!, { date: "2026-11-24", deload: false });
    const r = validateSessionAndWeek({ sessions: [gym, sprint], clubDates: ["2026-11-24"] }, c);
    expect(r.issues.some((i) => i.code === "too_many_sessions")).toBe(true);
    const ok = validateSessionAndWeek({ sessions: [gym, sprint], clubDates: [] }, c); // siłownia + sprint jednego dnia jako dwie sesje
    expect(ok.issues.some((i) => i.code === "too_many_sessions")).toBe(false);
    expect(ok.exposures.acceleration).toBeGreaterThan(0);
    expect(r.club.contentQuality).toBe("unknown_estimated");
    const merged = { ...gym, blocks: [...gym.blocks, ...sprint.blocks] };
    expect(validateSessionAndWeek({ sessions: [merged], clubDates: [] }, c).issues.some((i) => i.code === "merged_modules")).toBe(true);
  });
  it("MAS nie staje się MSS", () => {
    const mas = [{ type: "MAS" as const, value: 4.5, unit: "m/s" as const, date: "d", method: "5 min", quality: "field_estimate" as const }];
    expect(pctOfMss(8, mas)).toBeNull();
    expect(reached95OfMss(8, mas)).toBeNull();
    const mss = [...mas, { type: "MSS" as const, value: 8.4, unit: "m/s" as const, date: "d", method: "flying 30", quality: "validated" as const }];
    expect(reached95OfMss(8.2, mss)).toBe(true);
  });
  it("kontekst z historii: klub nieznany nie jest zerem (brak liczników klubu)", () => {
    const c = buildContext(declare(emptyState(), "equipment", ["kettlebell"]), { age: 17, level: "beginner", equipment: ["bodyweight"], weekInCycle: 1 });
    expect(c.declared.equipment).toContain("kettlebell");
  });
});

describe("cele, sezon, zmęczenie i sprzęt", () => {
  it("szablony celowe odwołują się do istniejących ćwiczeń i w pełnym profilu nic z nich nie odpada", () => {
    for (const t of GOAL_TEMPLATES) {
      for (const b of t.blocks) for (const i of b.items) for (const id of [i.exerciseId, ...(i.prefer ?? [])]) expect(VARIANTS[id], `${t.id}: ${id}`).toBeDefined();
      const s = generateSession(fullCtx(), t, { date: "2026-11-24", deload: false });
      expect(s.omitted, t.id).toEqual([]);
      expect(allItems(s).length).toBeGreaterThanOrEqual(t.blocks.reduce((a, b) => a + b.items.length, 0));
    }
  });
  it("hipertrofia: 7–12 powtórzeń; nigdy do upadku (V2: bez 0 RIR); doświadczeni dorośli 1–2 RIR, 16–17 lat 3–4", () => {
    const hyp = GOAL_TEMPLATES.find((t) => t.id === "hyp-lower")!;
    const adult = allItems(generateSession(fullCtx({ age: 25 }), hyp, { date: "d", deload: false }));
    const young = allItems(generateSession(fullCtx({ age: 16 }), hyp, { date: "d", deload: false }));
    const strengthHyp = (xs: typeof adult) => xs.filter((i) => i.rx.type === "strength" && i.rx.repsRange);
    expect(strengthHyp(adult).length).toBeGreaterThan(3);
    for (const i of strengthHyp(adult)) { expect(formatRx(i.rx)).toMatch(/7–12/); if (i.rx.type === "strength" && i.rx.lastSetToFailure) expect(VARIANTS[i.variantId]!.failureSafe).toBe(true); }
    expect(strengthHyp(adult).some((i) => i.rx.type === "strength" && i.rx.lastSetToFailure)).toBe(false);
    for (const i of strengthHyp(adult)) expect(i.rx.type === "strength" && i.rx.rir).toBe(1);
    for (const i of strengthHyp(young)) { expect(i.rx.type === "strength" && i.rx.lastSetToFailure).toBeFalsy(); expect(i.rx.type === "strength" && i.rx.rir).toBe(3); }
    // sztanga z plecami / ławki bez asekuracji nigdy nie jest „do upadku”
    for (const id of ["research-barbell-hip-thrust", "back-squat", "bench-press", "hang-power-clean", "kb-swing"]) expect(VARIANTS[id]!.failureSafe).toBeFalsy();
  });
  it("wybór szablonu: powrót, hipertrofia poza sezonem i w sezonie, drugi cel jako blok, domyślnie notatki trenera", () => {
    const base = { weekInCycle: 1, hasGym: true, level: "intermediate" as const, date: "2026-11-24" };
    expect(pickStrengthTemplate({ ...base, goal: "return" }).template.id).toBe("strength-return");
    expect(pickStrengthTemplate({ ...base, goal: "hypertrophy", season: "inseason" }).template.id).toBe("strength-maintenance");
    expect(["hyp-lower", "hyp-upper"]).toContain(pickStrengthTemplate({ ...base, goal: "hypertrophy", season: "offseason" }).template.id);
    expect(pickStrengthTemplate({ ...base, goal: "hypertrophy", season: "preseason", sessionVariant: "upper" }).template.id).toBe("hyp-upper");
    expect(pickStrengthTemplate({ ...base, goal: "strength", goal2: "hypertrophy", season: "preseason" }).template.blocks.at(-1)!.title).toBe("Hipertrofia (uzupełnienie)");
    expect(pickStrengthTemplate({ ...base, goal: "strength", goal2: "hypertrophy", season: "inseason" }).template.id).toBe("strength-volume");
    expect(pickStrengthTemplate({ ...base, goal: "speed" }).template.id).toBe("strength-volume");
  });
  it("w sezonie nie wchodzą nowe ciężkie ruchy poza pierwszym wyborem; znane już tak", () => {
    const slot = { id: "t", fn: "squat_main", role: "main_stimulus" as const, preferred: ["goblet-squat"] };
    const inSeason = fullCtx({ season: "inseason" });
    const e = getEligibleExercises(inSeason, slot);
    expect(e.eligible.map((v) => v.id)).not.toContain("research-barbell-front-squat");
    expect(e.rejected.find((r) => r.variantId === "research-barbell-front-squat")?.code).toBe("new_heavy_in_season");
    expect(getEligibleExercises(fullCtx({ season: "inseason", familiarVariants: ["research-barbell-front-squat"] }), slot).eligible.map((v) => v.id)).toContain("research-barbell-front-squat");
    expect(getEligibleExercises(fullCtx({ season: "preseason" }), slot).eligible.map((v) => v.id)).toContain("research-barbell-front-squat");
  });
  it("okolice meczu i dzień po meczu: lżejsze wersje dolnych partii, tylko góra", () => {
    expect(qualify(VARIANTS["back-squat"]!, fullCtx({ mdPhase: "MD+1" }))).toMatchObject({ ok: false, code: "near_match" });
    expect(qualify(VARIANTS["goblet-squat"]!, fullCtx({ mdPhase: "MD+1" }))).toEqual({ ok: true });
    expect(qualify(VARIANTS["back-squat"]!, fullCtx({ mdPhase: "MD-3" }))).toEqual({ ok: true });
    expect(qualify(VARIANTS["goblet-squat"]!, fullCtx({ sessionVariant: "upper" }))).toMatchObject({ ok: false, code: "upper_only" });
    expect(qualify(VARIANTS["db-bench-press"]!, fullCtx({ sessionVariant: "upper" }))).toEqual({ ok: true });
    const s = generateSession(fullCtx({ mdPhase: "MD+1" }), intensity, { date: "d", deload: false });
    expect(allItems(s).map((i) => i.variantId)).not.toContain("back-squat");
  });
  it("obciążenie tygodnia obniża dawkę i rodzaj ćwiczeń tak jak check-in", () => {
    const c = fullCtx({ weekLoad: "veryHigh" });
    const s = adaptPlanned(generateSession(c, intensity, { date: "d", deload: false }), OK_CHECK, false, c, "intensity");
    expect(allItems(s).map((i) => i.variantId)).not.toContain("hang-power-clean");
    expect(s.notes.join(" ")).toMatch(/obciążenie tego tygodnia/);
    const none = adaptPlanned(generateSession(fullCtx(), intensity, { date: "d", deload: false }), OK_CHECK, false, fullCtx(), "intensity");
    expect(none.notes.join(" ")).not.toMatch(/Mniej serii/);
  });
  it("gumy i sprzęt wchodzą tylko po deklaracji zawodnika", () => {
    const v = VARIANTS["ext-banded-glute-bridge"]!;
    const comps = setCompetences(emptyState(), v.prerequisites, "self_assessed", "d").competences;
    const without = ctx0({ competences: comps });
    expect(qualify(v, without)).toMatchObject({ ok: false, code: "no_setup" });
    const tokens = GEAR.find((g) => g.id === "mini-band")!.tokens;
    expect(qualify(v, ctx0({ competences: comps, declared: { equipment: tokens, environment: [], people: [] } }))).toEqual({ ok: true });
  });
  it("zamienniki wyprowadzone są oznaczone do przeglądu i nie łączą różnych funkcji", () => {
    const derived = SWAPS.filter((s) => s.status === "derived");
    expect(derived.length).toBeGreaterThan(100);
    for (const s of derived) { const a = VARIANTS[s.from]!, b = VARIANTS[s.to]!; expect(a.functions.includes(s.slotFn) && b.functions.includes(s.slotFn)).toBe(true); expect(a.family).toBe(b.family); }
    expect(derived.some((s) => s.from === "nordic-curl" && s.to === "sl-rdl-bw")).toBe(false);
  });
});

describe("nazwy i słownictwo", () => {
  it("każde ćwiczenie ma nazwę angielską (bez polskich znaków) i polski opis; sesje mają angielskie nazwy", async () => {
    const { sessionName } = await import("./names");
    for (const v of Object.values(VARIANTS)) {
      expect(v.nameEn, v.id).toMatch(/^[\x20-\x7E°–]+$/);
      expect(v.nameEn, v.id).not.toMatch(/[ąćęłńóśźż]/i);
      expect(v.namePl.length, v.id).toBeGreaterThan(2);
    }
    for (const t of [...TEMPLATES, ...GOAL_TEMPLATES]) expect(sessionName(t.id, t.name).en, t.id).toMatch(/^[\x20-\x7E–+]+$/);
  });
});

describe("ćwiczenia z puli silnika w zapisie kg i progresji", () => {
  it("nowe ćwiczenia z ciężarem są obsługiwane jak te z notatek trenera", async () => {
    const { suggestNext, isLoaded } = await import("../progress");
    expect(isLoaded("ext-dumbbell-lateral-raise")).toBe(true);
    expect(isLoaded("research-push-up")).toBe(false);
    const s = suggestNext("ext-dumbbell-lateral-raise", 7.5, "none", false, "all");
    expect(s?.options).toContain("raise");
    expect(s!.to - s!.from).toBe(1.25); // górna część ciała: mały krok
    expect(suggestNext("ext-dumbbell-lateral-raise", 7.5, "none", false, "partial")?.options).not.toContain("raise");
  });
});

describe("mobilność dynamiczna: rozgrzewka, aktywacja meczowa", () => {
  it("rozgrzewka jest pierwszym blokiem i pasuje do dnia (dół, góra, sprint)", async () => {
    const { withWarmup } = await import("./templates");
    const names = (t: Parameters<typeof withWarmup>[0], v?: "upper") => allItems(generateSession(fullCtx(), withWarmup(t, v), { date: "d", deload: false })).filter((i) => i.slot.blockTitle === "Warm-up").map((i) => i.variantId);
    const hypU = GOAL_TEMPLATES.find((t) => t.id === "hyp-upper")!;
    const sprint = TEMPLATES.find((t) => t.id === "sprint-a")!;
    const gen = generateSession(fullCtx(), withWarmup(intensity), { date: "d", deload: false });
    expect(gen.blocks[0]!.title).toBe("Warm-up");
    expect(gen.blocks[0]!.items.length).toBe(4);
    expect(names(sprint).every((id) => VARIANTS[id]!.functions.some((f) => f.startsWith("mobility")))).toBe(true);
    expect(names(sprint)).toContain("research-knee-to-wall-ankle-rock");
    expect(names(hypU).some((id) => /thoracic|open-book|wall-slide|scapular|shoulder/.test(id))).toBe(true);
    expect(names(intensity, "upper").every((id) => !VARIANTS[id]!.lowerBody)).toBe(true);
  });
  it("aktywacja przed meczem jest pełną sesją z mobilnością, sprężystością i lekkim przyspieszeniem", async () => {
    const { MATCH_ACTIVATION, withWarmup } = await import("./templates");
    const s = generateSession(fullCtx({ mdPhase: "MD-1" }), withWarmup(MATCH_ACTIVATION), { date: "d", deload: false });
    expect(s.omitted).toEqual([]);
    expect(allItems(s).length).toBe(6);
    expect(allItems(s).some((i) => i.rx.type === "sprint")).toBe(true);
    const beginner = generateSession(ctx0({ mdPhase: "MD-1" }), withWarmup(MATCH_ACTIVATION), { date: "d", deload: false });
    expect(allItems(beginner).length).toBeGreaterThanOrEqual(5); // mobilność niskiego ryzyka jest w planie z prośbą o potwierdzenie
  });
});

describe("sesje biegowe: formaty z puli wydolnościowej", () => {
  const mas = { ms: 4.4, kmh: 15.8, paceSecPerKm: 227 };
  const base = { mas, level: "intermediate" as const, checkIn: OK_CHECK };
  const run = async (c: AthleteContext, phase: "volume" | "intensity" | "deload", extra: Record<string, unknown> = {}) => { const { runPlan } = await import("./running"); return runPlan(c, { ...base, phase, ...extra }); };
  it("bez MAS zostaje test MAS; interwały MAS tylko z aktualnym MAS", async () => {
    expect((await run(fullCtx(), "volume", { mas: null })).isTest).toBe(true);
    const formats = new Set<string>();
    for (const seed of ["a", "b", "c", "d", "e", "f", "g", "h"]) formats.add((await run(fullCtx({ seed, season: "offseason" }), "volume")).variantId!);
    expect([...formats].every((id) => ["research-mas-based-running-intervals", "research-extensive-tempo-run-intervals"].includes(id))).toBe(true);
    expect(formats.size).toBe(2); // rotacja formatu między blokami
  });
  it("odmiany interwałów: 30/30 i małe gry z piłką zastępują blok, a w rozładowaniu są ignorowane", async () => {
    const f = fullCtx({ season: "offseason", seed: "a" });
    const std = await run(f, "volume");
    if (std.variantId !== "research-mas-based-running-intervals" && std.variantId !== "research-extensive-tempo-run-intervals") return;
    expect((await run(f, "volume", { alt: "30_30" })).title).toBe("Interwały 30/30");
    expect((await run(f, "volume", { alt: "ball" })).title).toBe("Małe gry z piłką");
    expect((await run(f, "deload", { alt: "ball" })).title).not.toBe("Małe gry z piłką");
  });
  it("intensywność: 15/15 lub powtarzane sprinty, a RSA tylko poza sezonem i nigdy MD-2/MD-3", async () => {
    const seeds = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"];
    const rsa = async (extra: Partial<AthleteContext>) => (await Promise.all(seeds.map((seed) => run(fullCtx({ seed, ...extra }), "intensity")))).filter((r) => r.variantId === "research-repeated-straight-line-sprints").length;
    expect(await rsa({ season: "preseason" })).toBeGreaterThan(0);
    expect(await rsa({ season: "inseason" })).toBe(0);
    expect(await rsa({ season: "offseason", mdPhase: "MD-2" })).toBe(0);
    expect(await rsa({ season: "offseason", mdPhase: "MD-3" })).toBe(0);
  });
  it("rozładowanie i ciężki dzień: bieg łatwy lub run-walk, bez interwałów", async () => {
    const f = fullCtx(); const noBike = { ...f, declared: { ...f.declared, equipment: f.declared.equipment.filter((t) => t !== "stationary_bike" && t !== "rowing_ergometer") } };
    for (const r of [await run(noBike, "deload"), await run(noBike, "volume", { checkIn: { recovery: 1, feeling: 1, less: false } })])
      expect(["research-continuous-easy-run", "research-run-walk-intervals"]).toContain(r.variantId);
  });
  it("rower i wioślarz tylko po deklaracji, i tylko gdy „dziś bez biegu” lub przeciążenie", async () => {
    const decl = { declared: { equipment: ["stationary_bike", "rowing_ergometer"], environment: [], people: [] } };
    const withGear = fullCtx(decl);
    expect((await run(fullCtx({ declared: { equipment: [], environment: [], people: [] } }), "volume", { noRunToday: true })).noGps).toBeFalsy();
    const bike = await run(withGear, "volume", { noRunToday: true });
    expect(bike.noGps).toBe(true);
    expect(["research-continuous-stationary-bike-ride", "research-stationary-bike-intervals", "research-rowing-ergometer-intervals"]).toContain(bike.variantId);
    expect((await run({ ...withGear, weekLoad: "veryHigh" }, "volume")).noGps).toBe(true);
    expect((await run(withGear, "volume")).noGps).toBeFalsy();
  });
});

describe("zapis serii i RIR (opcjonalny)", () => {
  it("maksimum tylko z serii ze znanym zapasem; „3+” i brak RIR nie dają oszacowania", async () => {
    const { estimate1RMFromSets, cleanSets } = await import("./setlog");
    expect(estimate1RMFromSets([{ reps: 5, kg: 100 }])).toBeNull();
    expect(estimate1RMFromSets([{ reps: 5, kg: 100, rir: 3 }])).toBeNull();
    expect(estimate1RMFromSets([{ reps: 5, kg: 100, rir: 1 }])).toBeCloseTo(100 * (1 + 6 / 30), 5);
    expect(cleanSets([{}, { reps: 0 }, { rir: 9 }])).toEqual([{ rir: 3 }]);
  });
  it("seria do upadku przed ostatnią, mniej powtórzeń niż w planie lub upadek wbrew planowi blokują zwiększenie ciężaru", async () => {
    const { adjustForSets } = await import("./setlog");
    const { suggestNext } = await import("../progress");
    const sug = suggestNext("back-squat", 100, "none", false, "all")!;
    expect(sug.options).toContain("raise");
    expect(adjustForSets(sug, [{ reps: 5, rir: 2 }, { reps: 5, rir: 1 }], { plannedReps: 5 }).options).toContain("raise");
    for (const sets of [[{ reps: 5, rir: 0 }, { reps: 5, rir: 2 }], [{ reps: 5, rir: 2 }, { reps: 4, rir: 1 }], [{ reps: 5, rir: 2 }, { reps: 5, rir: 0 }]]) {
      const a = adjustForSets(sug, sets, { plannedReps: 5 });
      expect(a.options).not.toContain("raise");
      expect(a.to).toBe(a.from);
    }
    // ostatnia seria do upadku jest zgodna z planem hipertrofii
    expect(adjustForSets(sug, [{ reps: 8, rir: 2 }, { reps: 8, rir: 0 }], { plannedReps: 7, lastSetToFailure: true }).options).toContain("raise");
    // podwójna progresja (hipertrofia 7–12): ciężar rośnie dopiero, gdy wszystkie serie dobiją do 12
    const low = adjustForSets(sug, [{ reps: 10, rir: 2 }, { reps: 9, rir: 1 }], { plannedReps: 7, topReps: 12 });
    expect(low.options).not.toContain("raise");
    expect(low.text).toContain("12");
    expect(adjustForSets(sug, [{ reps: 12, rir: 2 }, { reps: 12, rir: 1 }], { plannedReps: 7, topReps: 12 }).options).toContain("raise");
  });
  it("zapis serii trafia do historii wykonania i progresja go uwzględnia", () => {
    const st = recordExerciseOutcome(emptyState(), { sessionId: "a", exerciseId: "back-squat", variantVersion: 1, date: "d", planned: { type: "strength", sets: 2, reps: 5, load: { convention: "total_kg" } }, performed: { kg: 100, sets: 2, setLog: [{ reps: 5, rir: 0 }, { reps: 5, rir: 2 }] }, loadConvention: "total_kg", completion: "all", source: "plan" });
    expect(suggestProgression(st, "back-squat", { strain: "none", deload: false }).options).not.toContain("raise");
  });
});

describe("scalanie stanu silnika z chmurą", () => {
  it("historia jest sumą po identyfikatorze, a ustawienia wybiera nowsza strona (usunięta preferencja nie wraca)", async () => {
    const { mergeStates } = await import("./history");
    const ev = (id: string, date: string) => ({ id, sessionId: "s", exerciseId: "push-up", variantVersion: 1, date, planned: null, loadConvention: "bodyweight" as const, source: "plan" as const });
    const local = { ...emptyState(), events: [ev("a", "2026-01-02"), ev("b", "2026-01-03")], prefs: {}, updatedAt: "2026-02-02T10:00:00Z", seed: "L" };
    const remote = { ...emptyState(), events: [ev("b", "2026-01-03"), ev("c", "2026-01-01")], prefs: { "push-up": { mode: "avoid" as const, since: "2026-01-01" } }, updatedAt: "2026-02-01T10:00:00Z", seed: "R" };
    const m = mergeStates(local, remote);
    expect(m.events.map((e) => e.id)).toEqual(["c", "a", "b"]);
    expect(m.prefs).toEqual({}); // lokalna zmiana jest nowsza: preferencja usunięta lokalnie nie wraca
    expect(m.seed).toBe("L");
    expect(mergeStates(remote, local).prefs).toEqual({}); // wynik nie zależy od kolejności argumentów
    const newerRemote = { ...remote, updatedAt: "2026-03-01T00:00:00Z" };
    expect(mergeStates(local, newerRemote).prefs).toEqual(remote.prefs);
    expect(mergeStates(local, newerRemote).seed).toBe("R");
  });
  it("zapis lokalny powiadamia synchronizację, a wersja „silent” nie", async () => {
    const { saveExerciseState, onExerciseStateSaved } = await import("./history");
    let n = 0; const off = onExerciseStateSaved(() => { n++; });
    saveExerciseState(emptyState()); saveExerciseState(emptyState(), { silent: true });
    off();
    expect(n).toBe(1);
  });
});

describe("domyślnie nic nie jest pomijane z powodu umiejętności ani nadzoru", () => {
  const free = (o: Partial<AthleteContext> = {}) => ctx0({ strict: false, ...o });
  it("początkujący nieletni dostaje pełną sesję, ale bez najbardziej ryzykownych ruchów (lżejszy wariant w ich miejsce)", () => {
    const s = generateSession(free(), intensity, { date: "d", deload: false });
    expect(allItems(s)).toHaveLength(intensity.blocks.reduce((a, b) => a + b.items.length, 0));
    const ids = allItems(s).map((i) => i.variantId);
    for (const id of ["depth-jump-hurdle", "hang-power-clean", "nordic-assisted"]) expect(ids).not.toContain(id);
    // po wykonaniu ćwiczenia (familiarVariants) wraca do puli
    expect(qualify(VARIANTS["hang-power-clean"]!, free({ familiarVariants: ["hang-power-clean"] })).ok).toBe(true);
  });
  it("początkujący dorosły dostaje pełną sesję; ćwiczenia z nadzorem i bez potwierdzenia mają dopiski, nic nie odpada", () => {
    const s = generateSession(free({ age: 19 }), intensity, { date: "d", deload: false });
    const total = intensity.blocks.reduce((a, b) => a + b.items.length, 0);
    expect(allItems(s)).toHaveLength(total);
    expect(s.omitted).toEqual([]);
    const clean = allItems(s).find((i) => i.variantId === "hang-power-clean")!;
    expect(clean.soft).toContain("supervision");
    const blocks = toBlocks(s).flatMap((b) => b.items);
    expect(blocks.find((i) => i.exerciseId === "hang-power-clean")?.confirmNote).toBe("naucz się pod okiem trenera");
    expect(blocks.find((i) => i.exerciseId === "facepull")?.confirmNote).toBeUndefined(); // brak nadzoru: bez etykiety
  });
  it("brak sprzętu nadal zamienia na inne ćwiczenie tej funkcji, a sesja zostaje pełna", () => {
    const s = generateSession(free({ equipment: ["bodyweight"] }), intensity, { date: "d", deload: false });
    expect(allItems(s).length).toBeGreaterThanOrEqual(intensity.blocks.reduce((a, b) => a + b.items.length, 0) - 1);
    for (const i of allItems(s)) expect(qualify(VARIANTS[i.variantId]!, free({ equipment: ["bodyweight"] })).ok).toBe(true);
  });
  it("dzień po meczu (tylko góra): sesja jest uzupełniona innymi ćwiczeniami na górę ciała do liczby z szablonu", () => {
    const s = generateSession(free({ sessionVariant: "upper", mdPhase: "MD+1" }), intensity, { date: "d", deload: false });
    const total = intensity.blocks.reduce((a, b) => a + b.items.length, 0);
    expect(allItems(s)).toHaveLength(total);
    expect(allItems(s).every((i) => !VARIANTS[i.variantId]!.lowerBody)).toBe(true);
    expect(s.blocks.some((b) => b.title === "Uzupełnienie")).toBe(true);
  });
  it("tryb restrykcyjny nadal blokuje (przełącznik produktu)", () => {
    expect(qualify(VARIANTS["back-squat"]!, ctx0({ strict: true })).ok).toBe(false);
    expect(qualify(VARIANTS["back-squat"]!, ctx0({ strict: false })).ok).toBe(true);
  });
});

describe("przerwa między seriami", () => {
  it("pozycje robocze mają restS, rozgrzewka nie", () => {
    const t = withWarmup(intensity);
    const s = generateSession(ctx0({ strict: false, age: 20 }), t, { date: "d", deload: false });
    const blocks = toBlocks(s);
    const warm = blocks.find((b) => b.title === "Warm-up")!;
    expect(warm.items.every((i) => i.restS === undefined)).toBe(true);
    const work = blocks.filter((b) => b.title !== "Warm-up").flatMap((b) => b.items);
    expect(work.some((i) => (i.restS ?? 0) >= 90)).toBe(true);
  });
});

describe("dawki zależą od roli ćwiczenia", () => {
  const ranges = (id: string, role: "main_stimulus" | "accessory", phase: "volume" | "intensity") => {
    const rx = prescribe(VARIANTS[id]!, role, phase);
    return rx.type === "strength" ? { r: rx.repsRange, sets: rx.sets, text: formatRx(rx) } : null;
  };
  it("izolacje 12–15, pomocnicze złożone 8–12, główne 5–8 (objętość) i 3–5 (intensywność)", () => {
    expect(ranges("ext-dumbbell-lateral-raise", "accessory", "volume")?.r).toEqual([12, 15]);
    expect(ranges("ext-dumbbell-biceps-curl", "accessory", "volume")?.r).toEqual([12, 15]);
    expect(ranges("db-row", "accessory", "volume")?.r).toEqual([8, 12]);
    expect(ranges("db-row", "accessory", "intensity")?.r).toEqual([6, 8]);
    expect(ranges("back-squat", "main_stimulus", "volume")?.r).toEqual([5, 8]);
    expect(ranges("back-squat", "main_stimulus", "intensity")?.r).toEqual([3, 5]);
  });
  it("jednostronne ćwiczenia góry mają „/ stronę”, dołu „/ nogę”", () => {
    expect(ranges("db-row", "accessory", "volume")?.text).toContain("/ stronę");
    const lunge = Object.values(VARIANTS).find((v) => v.laterality === "unilateral" && v.family === "squat" && v.allowedPrescriptionTypes[0] === "strength");
    if (lunge) expect(formatRx(prescribe(lunge, "accessory", "volume"))).toContain("/ nogę");
  });
});

describe("sprint: rozbieg, objętość wg zawodnika i dnia", () => {
  const sprintA = () => withWarmup(TEMPLATES.find((t) => t.id === "sprint-a")!);
  const c = (o: Partial<AthleteContext>) => ctx0({ strict: false, ...o });
  const sprints = (s: ReturnType<typeof generateSession>) => allItems(s).filter((i) => i.rx.type === "sprint");
  it("sesja sprintu ma blok rozbiegu narastającego po rozgrzewce", () => {
    const t = sprintA();
    expect(t.blocks[1]!.title).toBe("Rozbieg narastający");
    expect(allItems(generateSession(c({ age: 20 }), t, { date: "d", deload: false })).some((i) => i.variantId.includes("progressive-build-up"))).toBe(true);
  });
  it("początkujący ma mniej powtórzeń, nieletni sprint do 30 m, MD-3 do 20 m", () => {
    const t = TEMPLATES.find((x) => x.id === "sprint-b")!;
    const adv = Math.max(...sprints(generateSession(c({ age: 20, level: "advanced" }), t, { date: "d", deload: false })).map((i) => i.rx.sets));
    const beg = Math.max(...sprints(generateSession(c({ age: 20, level: "beginner" }), t, { date: "d", deload: false })).map((i) => i.rx.sets));
    expect(beg).toBeLessThan(adv);
    for (const i of sprints(generateSession(c({ age: 15 }), t, { date: "d", deload: false }))) expect(i.rx.type === "sprint" && i.rx.workM).toBeLessThanOrEqual(30);
    const md3 = sprints(generateSession(c({ age: 20, mdPhase: "MD-3" }), t, { date: "d", deload: false }));
    expect(md3.length).toBeGreaterThan(0);
    for (const i of md3) expect(i.rx.type === "sprint" && i.rx.workM).toBeLessThanOrEqual(20);
  });
});

describe("schłodzenie i rozgrzewka biegowa", () => {
  it("sesje z withWarmup kończą się blokiem Cool-down; aktywacja meczowa nie", () => {
    for (const id of ["strength-intensity", "sprint-a", "hyp-lower"]) {
      const t = withWarmup(TEMPLATES.find((x) => x.id === id) ?? GOAL_TEMPLATES.find((x) => x.id === id)!);
      expect(t.blocks[t.blocks.length - 1]!.title).toBe("Cool-down");
    }
    expect(withWarmup(MATCH_ACTIVATION).blocks.some((b) => b.title === "Cool-down")).toBe(false);
  });
});
