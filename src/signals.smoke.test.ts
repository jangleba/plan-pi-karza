// @vitest-environment jsdom
import { act, createElement } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Root } from "react-dom/client";
import { loadSignals } from "./lib/signalStore";

let root: Root, host: HTMLElement;
beforeEach(() => { vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true); window.localStorage.clear(); vi.useFakeTimers(); host = document.createElement("div"); document.body.append(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.useRealTimers(); });
const click = async (t: string) => { const b = [...document.body.querySelectorAll("button")].find((x) => x.textContent?.includes(t)); expect(b, t).toBeTruthy(); await act(async () => b!.click()); };

it("sygnały: start pokazuje regułę, seria biegnie, zakończenie zapisuje wynik i pokazuje wnioski", async () => {
  const { createRoot } = await import("react-dom/client");
  const { SignalTrainer } = await import("./SignalTrainer");
  root = createRoot(host);
  await act(async () => root.render(createElement(SignalTrainer, { defaultDual: true, onClose: () => {} })));
  await click("Start");
  expect(document.body.textContent).toContain("Zapamiętaj regułę");
  await click("Zaczynamy serię");
  await act(async () => { vi.advanceTimersByTime(100); });
  await click("Dobrze");
  await click("Zakończ");
  expect(document.body.textContent).toContain("Wnioski");
  const r = loadSignals();
  expect(r).toHaveLength(1);
  expect(r[0]!.correct).toBe(1);
});
