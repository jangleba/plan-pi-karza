// @vitest-environment jsdom
import { act, createElement } from "react";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import type { Root } from "react-dom/client";

let createRoot: typeof import("react-dom/client").createRoot;
let SessionSheet: typeof import("./SessionSheet").SessionSheet;
let loadExerciseState: typeof import("./engine").loadExerciseState;
let root: Root, host: HTMLElement;
const day = { date: "2026-11-24", phase: "free" as const, isMatch: false, isClub: false, session: { kind: "strength" as const, variant: "full" as const, reason: "" } };
const checkIn = { recovery: 3 as const, feeling: 3 as const, less: false };

beforeAll(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  ({ createRoot } = await import("react-dom/client"));
  ({ SessionSheet } = await import("./SessionSheet"));
  ({ loadExerciseState } = await import("./engine"));
});
afterAll(() => vi.unstubAllGlobals());
beforeEach(() => { window.localStorage.clear(); host = document.createElement("div"); document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
const buttons = () => [...document.body.querySelectorAll("button")];
const click = async (text: string) => { const b = buttons().find((x) => x.textContent?.includes(text)); expect(b, text).toBeTruthy(); await act(async () => b!.click()); };
/** Otwiera „Zmień” kolejnych ćwiczeń, aż pojawi się „Umiem to ćwiczenie” (etykiety „do potwierdzenia” już nie ma), i potwierdza. */
const confirmSkill = async () => {
  const n = document.body.querySelectorAll('[aria-label^="Zmień:"]').length;
  for (let i = 0; i < n; i++) {
    const b = document.body.querySelectorAll('[aria-label^="Zmień:"]')[i] as HTMLButtonElement | undefined;
    if (!b) break;
    await act(async () => b.click());
    const ok = buttons().find((x) => x.textContent?.includes("Umiem to ćwiczenie"));
    if (ok) { await act(async () => ok.click()); return true; }
    const close = buttons().find((x) => /Zamknij|Anuluj|Wróć/.test(x.textContent ?? ""));
    if (close) await act(async () => close.click());
  }
  return false;
};
const render = () => act(async () => root.render(createElement(SessionSheet, { day, checkIn, checkedIn: true, weekInCycle: 3, level: "beginner", position: "pomocnik", hasGym: true, equipment: ["gym", "bodyweight"], age: 19, onClose: () => {} })));

it("sesja siłowa jest pełna: nic nie odpada z powodu umiejętności ani nadzoru, są tylko dopiski; potwierdzenie przy ćwiczeniu zapisuje stan", async () => {
  await render();
  const text = () => document.body.textContent ?? "";
  expect(text()).toContain("Hang Power Clean"); // pełna sesja trenera (dorosły)
  expect(text()).toContain("naucz się pod okiem trenera");
  expect(text()).not.toContain("Pominięte");
  expect(await confirmSkill()).toBe(true);
  const st = loadExerciseState();
  expect(Object.keys(st.competences).length).toBeGreaterThan(0);
  expect(Object.values(st.competences).every((c) => c.source === "self_assessed")).toBe(true);
});

it("zamiana i usunięcie działają z listy „Zmień” i przetrwają ponowne otwarcie sesji", async () => {
  await render();
  const change = [...document.body.querySelectorAll('[aria-label^="Zmień:"]')] as HTMLButtonElement[];
  expect(change.length).toBeGreaterThan(0);
  const n = change.length;
  await act(async () => change[0]!.click());
  await click("Usuń z dzisiejszej sesji");
  expect(document.body.querySelectorAll('[aria-label^="Zmień:"]').length).toBe(n - 1);
  await act(async () => root.unmount());
  root = createRoot(host);
  await render();
  expect(document.body.querySelectorAll('[aria-label^="Zmień:"]').length).toBe(n - 1);
});

it("cel „masa mięśniowa” poza sezonem daje szablon hipertrofii z ćwiczeniami z gumami po deklaracji sprzętu", async () => {
  const { GearPicker } = await import("./GearPicker");
  await act(async () => root.render(createElement(GearPicker)));
  await click("Mini guma");
  await click("Długie gumy");
  await click("Punkt zaczepienia gumy");
  expect(loadExerciseState().declared.equipment).toEqual(expect.arrayContaining(["light_band", "band", "secure_anchor"]));
  await act(async () => root.unmount());
  root = createRoot(host);
  const d = { ...day, date: "2026-11-25" };
  await act(async () => root.render(createElement(SessionSheet, { day: d, checkIn, checkedIn: true, weekInCycle: 3, level: "intermediate", position: "pomocnik", hasGym: false, equipment: ["bodyweight"], age: 20, season: "offseason", goal: "hypertrophy", onClose: () => {} })));
  const text = document.body.textContent ?? "";
  expect(text).toMatch(/Hypertrophy/);
  expect(document.body.textContent).toMatch(/7–12/);
});

it("potwierdzenie umiejętności jest przy samym ćwiczeniu (Zmień), a sprzęt w profilu – bez banera „pokaż pełną sesję”", async () => {
  await render();
  expect(document.body.textContent).not.toContain("pokaż pełną sesję");
  expect(await confirmSkill()).toBe(true);
  expect(Object.values(loadExerciseState().competences).some((c) => c.source === "self_assessed")).toBe(true);
  const { ProfileSheet } = await import("./ProfileSheet");
  await act(async () => root.unmount());
  root = createRoot(host);
  await act(async () => root.render(createElement(ProfileSheet, { profile: { name: "Kuba" } as never, onClose: () => {}, onSettings: () => {} })));
  await click("Hantle");
  expect(loadExerciseState().declared.equipment).toContain("dumbbells");
});

it("karta ćwiczenia z puli silnika pokazuje animację roboczą, a bez rysunku kartę tekstową", async () => {
  const { ExerciseSheet } = await import("./exercises/ExerciseSheet");
  await act(async () => root.render(createElement(ExerciseSheet, { id: "research-wall-sit", onClose: () => {} })));
  expect(document.body.querySelector("svg[aria-label='Animacja ćwiczenia']")).not.toBeNull();
  expect(document.body.textContent).toContain("Rysunek roboczy");
  await act(async () => root.render(createElement(ExerciseSheet, { id: "research-side-lying-open-book", onClose: () => {} })));
  expect(document.body.querySelector("svg[aria-label='Animacja ćwiczenia']")).toBeNull();
  expect(document.body.textContent).toContain("Opis tekstowy");
});

it("po sesji można opcjonalnie zapisać serie (powt., RIR); bez tego zapis kg działa jak dotąd", async () => {
  await render();
  const kg = document.body.querySelector('input[inputmode="decimal"]') as HTMLInputElement;
  expect(kg).toBeTruthy();
  await act(async () => { Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")!.set!.call(kg, "40"); kg.dispatchEvent(new window.Event("input", { bubbles: true })); });
  await click("Koniec sesji");
  expect(document.body.textContent).toContain("Szczegóły serii (opcjonalnie)");
  const rir0 = document.body.querySelector('[aria-label="Seria 1: zapas powtórzeń"] button') as HTMLButtonElement;
  await act(async () => rir0.click());
  expect(rir0.getAttribute("aria-pressed")).toBe("true");
  await click("Wszystkie powtórzenia");
  await click("Zapisz");
  const ev = loadExerciseState().events.filter((e) => e.source === "plan");
  expect(ev.length).toBeGreaterThan(0);
  expect(ev.some((e) => e.performed?.setLog?.[0]?.rir === 0)).toBe(true);
});

it("Mój sprzęt: można wyczyścić zaznaczony sprzęt i przywrócić zmienione ćwiczenia", async () => {
  const { GearPicker } = await import("./GearPicker");
  const { saveExerciseState, emptyState, declare } = await import("./engine");
  saveExerciseState({ ...declare(emptyState(), "equipment", ["light_band"]), prefs: { "back-squat": { mode: "avoid", since: "2026-12-01" } } });
  await act(async () => root.render(createElement(GearPicker)));
  expect(document.body.textContent).toContain("Wyczyść zaznaczony sprzęt");
  expect(document.body.textContent).toContain("(1)");
  await click("Przywróć ćwiczenia");
  expect(loadExerciseState().prefs).toEqual({});
  await click("Wyczyść zaznaczony sprzęt");
  expect(loadExerciseState().declared.equipment).toEqual([]);
});

it("V2 T03: zgłoszony nowy ból blokuje sesję w interfejsie i nie pokazuje ćwiczeń", async () => {
  await act(async () => root.render(createElement(SessionSheet, { day, checkIn: { ...checkIn, symptom: "pain" as const }, checkedIn: true, weekInCycle: 3, level: "beginner", position: "pomocnik", hasGym: true, equipment: ["gym", "bodyweight"], age: 19, onClose: () => {} })));
  expect(document.body.textContent).toContain("dziś nie trenuj");
  expect(document.body.textContent).not.toContain("Back Squat");
  expect(document.body.querySelector('[aria-label^="Zmień:"]')).toBeNull();
});
