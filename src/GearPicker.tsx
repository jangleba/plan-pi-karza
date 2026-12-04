import { useState } from "react";
import { GEAR, declare, loadExerciseState, saveExerciseState } from "./engine";
import type { ExerciseState, GearItem } from "./engine";

const has = (s: ExerciseState, g: GearItem) => g.tokens.every((t) => (g.kind === "people" ? s.declared.people : s.declared.equipment).includes(t));

/** Małe pytanie o sprzęt: kafelki zapisują się od razu (lokalnie), można pominąć i zmienić później. */
export function GearPicker() {
  const [st, setSt] = useState<ExerciseState>(loadExerciseState);
  const toggle = (g: GearItem) => {
    const cur = loadExerciseState();
    const key = g.kind === "people" ? "people" : "equipment";
    const next = has(cur, g)
      ? { ...cur, declared: { ...cur.declared, [key]: cur.declared[key].filter((t) => !g.tokens.includes(t)) } }
      : declare(cur, key, g.tokens);
    saveExerciseState(next);
    setSt(next);
  };
  const avoided = Object.values(st.prefs).filter((p) => p.mode === "avoid" || p.mode === "skip_next").length;
  const anyGear = st.declared.equipment.length + st.declared.people.length > 0;
  const clearGear = () => { const next = { ...loadExerciseState(), declared: { ...loadExerciseState().declared, equipment: [], people: [] } }; saveExerciseState(next); setSt(next); };
  const clearPrefs = () => { const next = { ...loadExerciseState(), prefs: {} }; saveExerciseState(next); setSt(next); };
  return (
    <>
    <div className="grid grid-cols-2 gap-2" role="group" aria-label="Sprzęt">
      {GEAR.map((g) => {
        const on = has(st, g);
        return (
          <button key={g.id} type="button" aria-pressed={on} onClick={() => toggle(g)}
            className={`rounded-2xl px-2 py-2.5 text-[13px] font-medium leading-tight ${on ? "bw-sel-tone font-semibold" : "border border-hairline bg-card text-ink"}`}>{g.label}</button>
        );
      })}
    </div>
    {(anyGear || avoided > 0) && (
      <div className="mt-3 flex flex-col items-start gap-1.5">
        {anyGear && <button type="button" onClick={clearGear} className="text-xs text-muted underline">Wyczyść zaznaczony sprzęt</button>}
        {avoided > 0 && <button type="button" onClick={clearPrefs} className="text-xs text-muted underline">Przywróć ćwiczenia, które wcześniej zmieniłeś lub pominąłeś ({avoided})</button>}
      </div>
    )}
    </>
  );
}
