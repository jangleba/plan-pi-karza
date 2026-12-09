import { FIELD_H as H, FIELD_W as W } from "../engine/sim";

/** Boisko jak w transmisji: pasy murawy, pełne oznaczenia (pola karne, bramkowe, łuki, punkty) i delikatne przyciemnienie brzegów. */
export function PitchDefs() {
  return (
    <defs>
      <linearGradient id="bwGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4aa564" /><stop offset="1" stopColor="#388f52" /></linearGradient>
      <radialGradient id="bwVig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.6" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.28" /></radialGradient>
      <radialGradient id="bwShirt" cx="0.35" cy="0.3" r="0.9"><stop offset="0" stopColor="#fff" stopOpacity="0.4" /><stop offset="0.6" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.3" /></radialGradient>
    </defs>
  );
}

export function Pitch() {
  const L = "#ffffffcc", sw = 0.32;
  const stripes = Array.from({ length: 10 }, (_, i) => i);
  const pa = 16.5, ga = 5.5, pw = 40.3, gw = 18.3, gl = 7.32;
  return (
    <g>
      <rect width={W} height={H} fill="url(#bwGrass)" />
      {stripes.map((i) => i % 2 === 0 && <rect key={i} x={(W / 10) * i} y={0} width={W / 10} height={H} fill="#ffffff" opacity={0.045} />)}
      <g fill="none" stroke={L} strokeWidth={sw}>
        <rect x={0.4} y={0.4} width={W - 0.8} height={H - 0.8} />
        <line x1={W / 2} y1={0.4} x2={W / 2} y2={H - 0.4} />
        <circle cx={W / 2} cy={H / 2} r={9.15} />
        {[0, 1].map((s) => {
          const x = s === 0 ? 0.4 : W - 0.4, d = s === 0 ? 1 : -1;
          return (
            <g key={s}>
              <rect x={s === 0 ? x : x - pa} y={(H - pw) / 2} width={pa} height={pw} />
              <rect x={s === 0 ? x : x - ga} y={(H - gw) / 2} width={ga} height={gw} />
              <path d={`M ${x + d * pa} ${H / 2 - 7.3} A 9.15 9.15 0 0 ${s === 0 ? 1 : 0} ${x + d * pa} ${H / 2 + 7.3}`} />
              <rect x={s === 0 ? x - 1.6 : x} y={(H - gl) / 2} width={1.6} height={gl} stroke="#ffffff99" />
            </g>
          );
        })}
      </g>
      <g fill={L}>
        <circle cx={W / 2} cy={H / 2} r={0.45} /><circle cx={11} cy={H / 2} r={0.4} /><circle cx={W - 11} cy={H / 2} r={0.4} />
      </g>
      <rect width={W} height={H} fill="url(#bwVig)" pointerEvents="none" />
    </g>
  );
}

/** Zawodnik: cień pod nogami, koszulka z połyskiem, numer. */
export function Marker({ x, y, fill, num, r = 1.8, ring }: { x: number; y: number; fill: string; num?: number | string; r?: number; ring?: string }) {
  return (
    <g style={{ pointerEvents: "none" }}>
      <ellipse cx={x + 0.5} cy={y + r * 0.9} rx={r * 1.05} ry={r * 0.45} fill="#000" opacity={0.28} />
      {ring && <circle cx={x} cy={y} r={r + 1.5} fill="none" stroke={ring} strokeWidth={0.6} />}
      <circle cx={x} cy={y} r={r} fill={fill} stroke="#fff" strokeWidth={0.3} />
      <circle cx={x} cy={y} r={r} fill="url(#bwShirt)" />
      {num !== undefined && <text x={x} y={y + r * 0.42} fontSize={r * 1.15} fontWeight={700} textAnchor="middle" fill="#fff">{num}</text>}
    </g>
  );
}

export function BallMark({ x, y }: { x: number; y: number }) {
  return (
    <g style={{ pointerEvents: "none" }}>
      <ellipse cx={x + 0.3} cy={y + 0.8} rx={0.9} ry={0.35} fill="#000" opacity={0.3} />
      <circle cx={x} cy={y} r={0.85} fill="#fff" stroke="#222" strokeWidth={0.2} />
      <circle cx={x} cy={y} r={0.3} fill="#222" />
    </g>
  );
}
