import { useState } from "react";
import { SignalTrainer } from "./SignalTrainer";

/** Wejście do sygnałów reakcji (pełny ekran: kolor = kierunek, strzałki, cyfry, zadanie podwójne z piłką). */
export function CueTrainer() {
  const [open, setOpen] = useState(false);
  return (
    <section className="rounded-2xl border border-hairline bg-card p-4">
      <h3 className="text-base font-semibold">Sygnały reakcji</h3>
      <p className="mt-1 text-sm text-muted">Duży kolor, strzałka lub cyfra na cały ekran, z dźwiękiem. Kolor może oznaczać kierunek, a reguła zmienia się co serię.</p>
      <button onClick={() => setOpen(true)} className="mt-3 w-full rounded-xl bw-grad py-2.5 text-sm font-medium">Otwórz na pełnym ekranie</button>
      {open && <SignalTrainer onClose={() => setOpen(false)} />}
    </section>
  );
}
