import { Sheet } from "./Sheet";
import { GearPicker } from "./GearPicker";
import type { Profile } from "./engine";

/** Profil (po dotknięciu inicjału): sprzęt do ćwiczeń – gumy, hantle i inne. Niczego nie zakładamy za zawodnika. */
export function ProfileSheet({ profile, onClose, onSettings }: { profile: Profile; onClose: () => void; onSettings: () => void }) {
  return (
    <Sheet title={profile.name || "Profil"} onClose={onClose}>
      <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Sprzęt do ćwiczeń</h3>
      <p className="mb-3 text-sm text-muted">Zaznacz, co masz – dobierzemy ćwiczenia z gumami, hantlami i innym sprzętem.</p>
      <GearPicker />
      <button type="button" onClick={onSettings} className="mt-5 w-full rounded-2xl bg-canvas py-3 text-sm">Wszystkie ustawienia</button>
    </Sheet>
  );
}
