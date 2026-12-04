import type { CSSProperties, ReactNode } from "react";
import { PASTEL, type Pastel } from "./lib/pastel";

export type TileIconKind = "extra" | "today" | "goal" | "english";

/** Pastel każdego kafelka: mała, spokojna plamka koloru, żeby kafelki dało się odróżnić bez „kolorowania” całych kart. */
export const TILE_TONE: Record<TileIconKind, Pastel> = { extra: PASTEL.mint, today: PASTEL.peach, goal: PASTEL.lavender, english: PASTEL.blue };

const PATHS: Record<TileIconKind, string> = {
  extra: "M3 12h3.5l2.5-6 4 12 2.5-6H21",
  today: "M4.5 7.5h15v12h-15zM4.5 11h15M8.5 4.5v4M15.5 4.5v4",
  goal: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 12h.01",
  english: "M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 16.5h-7l-4 3v-3H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5z",
};

/** Mała ikona liniowa w pastelowym kółku, do nagłówka kafelka. */
export function TileIcon({ kind }: { kind: TileIconKind }) {
  const t = TILE_TONE[kind];
  return (
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full" style={{ background: t.s, boxShadow: `inset 0 0 0 1px ${t.c}` }} aria-hidden="true">
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke={t.i} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={PATHS[kind]} /></svg>
    </span>
  );
}

/** Nagłówek kafelka: ikona + podpis. */
export function TileHead({ kind, children }: { kind: TileIconKind; children: string }) {
  return <div className="flex items-center gap-2"><TileIcon kind={kind} /><h2 className="truncate text-[13px] text-muted">{children}</h2></div>;
}

/**
 * Minimalistyczny kafelek Startu: ikona w rogu, na dole jedna duża wartość i krótki podpis.
 * Cały kafelek jest przyciskiem (żadnych drugich przycisków w środku), więc ekran jest spokojny.
 */
export function MiniTile({ kind, label, value, sub, onClick, disabled, style, progress, ariaLabel }: {
  kind: TileIconKind; label: string; value: ReactNode; sub?: string; onClick?: () => void; disabled?: boolean; style?: CSSProperties; progress?: number; ariaLabel?: string;
}) {
  const t = TILE_TONE[kind];
  return (
    <button onClick={onClick} disabled={disabled || !onClick} style={style} aria-label={ariaLabel ?? label}
      className="bw-rise flex min-h-[132px] flex-col justify-between rounded-[26px] bg-card p-4 text-left shadow-[0_1px_2px_rgba(20,30,50,0.05)] ring-1 ring-black/[0.04] active:scale-[0.98] disabled:active:scale-100">
      <span className="flex h-9 w-9 items-center justify-center rounded-full" style={{ background: t.s }} aria-hidden="true">
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke={t.i} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={PATHS[kind]} /></svg>
      </span>
      <span className="block">
        <span className="block text-[12px] text-muted">{label}</span>
        <span className="mt-0.5 line-clamp-2 block text-[20px] font-semibold leading-tight tracking-tight tabular-nums">{value}</span>
        {progress !== undefined
          ? <span className="mt-2 block h-1 rounded-full bg-hairline"><span className="block h-1 rounded-full transition-[width] duration-700" style={{ width: `${progress}%`, background: t.i }} /></span>
          : <span className="mt-0.5 block h-4 truncate text-[12px] text-muted">{sub ?? ""}</span>}
      </span>
    </button>
  );
}
