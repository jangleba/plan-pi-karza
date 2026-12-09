import { useMemo, useRef, useState } from "react";
import { FIELD_H, FIELD_W, nextQuestion, rateOptions, type OptionResult, type World } from "../engine/sim";
import { Overlay } from "../Overlay";

const C = { us: "#2f6fb3", them: "#c8443f", gk: "#e0b23a", me: "#1d1d1f", ok: "#2e9e62", bad: "#c8443f" };

/** Tablica taktyczna: przesuwasz zawodników palcem i od razu widzisz, które podania dojdą, a które zostaną przecięte. */
export function Tactics({ position, onClose }: { position?: string; onClose: () => void }) {
  const [world, setWorld] = useState<World>(() => nextQuestion(Math.floor(Math.random() * 1e6) + 1, position).world);
  const [rated, setRated] = useState<OptionResult[]>(() => rateOptions(world));
  const [drag, setDrag] = useState<string | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const me = world.agents.find((a) => a.id === "P")!;
  const name = (id: string) => world.agents.find((a) => a.id === id)?.name ?? id;
  const safe = rated.filter((r) => r.kept);
  const best = safe[0]?.id;

  const toField = (e: React.PointerEvent) => {
    const m = svg.current!.getScreenCTM()!.inverse();
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    return { x: Math.max(1, Math.min(FIELD_W - 1, p.x)), y: Math.max(1, Math.min(FIELD_H - 1, p.y)) };
  };
  const move = (e: React.PointerEvent) => {
    if (!drag) return;
    const p = toField(e);
    setWorld((w) => {
      const c = structuredClone(w);
      const a = c.agents.find((x) => x.id === drag)!;
      a.pos.x = p.x; a.pos.y = p.y;
      if (drag === "P") { c.ball.pos.x = p.x; c.ball.pos.y = p.y; }
      return c;
    });
  };
  const drop = () => { if (!drag) return; setDrag(null); setRated(rateOptions(structuredClone(world))); };
  const fresh = () => { const w = nextQuestion(Math.floor(Math.random() * 1e6) + 1, position).world; setWorld(w); setRated(rateOptions(w)); };

  const verdict = useMemo(() => {
    if (!rated.length) return "Brak kolegów do podania.";
    if (!safe.length) return "Żadne podanie nie dojdzie. Przesuń kolegę w wolne miejsce albo cofnij zawodnika z piłką.";
    return `Najlepsze zagranie: do ${name(best!)}. Bezpiecznych podań: ${safe.length} z ${rated.length}.`;
  }, [rated, world]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Overlay>
      <div className="bw-sheet fixed inset-0 z-50 flex select-none flex-col overflow-y-auto bg-card p-4 pb-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Tablica taktyczna</h2>
          <button onClick={onClose} className="text-sm text-muted">Zamknij</button>
        </div>
        <p className="mb-2 text-[15px] leading-snug">Przesuwaj zawodników palcem. Linie pokazują, czy podanie dojdzie.</p>
        <svg ref={svg} viewBox={`0 0 ${FIELD_W} ${FIELD_H}`} className="w-full shrink-0 touch-none select-none rounded-2xl" style={{ background: "#3f9a5b" }}
          onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}>
          <rect x={0.3} y={0.3} width={FIELD_W - 0.6} height={FIELD_H - 0.6} fill="none" stroke="#ffffff88" strokeWidth={0.4} />
          <line x1={FIELD_W / 2} y1={0} x2={FIELD_W / 2} y2={FIELD_H} stroke="#ffffff88" strokeWidth={0.4} />
          {rated.map((r) => {
            const a = world.agents.find((x) => x.id === r.id)!;
            return <line key={r.id} x1={me.pos.x} y1={me.pos.y} x2={a.pos.x} y2={a.pos.y} stroke={r.kept ? C.ok : C.bad} strokeWidth={r.id === best ? 1.1 : 0.55} strokeDasharray={r.kept ? undefined : "1.6 1.2"} />;
          })}
          {world.agents.map((a) => {
            const fill = a.id === "P" ? C.me : a.role === "GK" ? C.gk : a.team === "us" ? C.us : C.them;
            return (
              <g key={a.id} onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); setDrag(a.id); }} style={{ cursor: "grab" }}>
                <circle cx={a.pos.x} cy={a.pos.y} r={4.2} fill="transparent" />
                {a.id === best && <circle cx={a.pos.x} cy={a.pos.y} r={3.4} fill="none" stroke="#fff" strokeWidth={0.6} />}
                <circle cx={a.pos.x} cy={a.pos.y} r={a.id === "P" ? 2.1 : 1.7} fill={fill} stroke="#fff" strokeWidth={0.35} />
                {a.team === "us" && <text x={a.pos.x} y={a.pos.y + 0.8} fontSize={2.2} fontWeight={700} textAnchor="middle" fill="#fff" style={{ pointerEvents: "none" }}>{a.number}</text>}
              </g>
            );
          })}
        </svg>
        <p className="mt-3 text-[17px] font-semibold leading-snug">{verdict}</p>
        <ul className="mt-3 space-y-1.5 text-[14px]">
          <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: C.me }} />Czarny: Ty z piłką</li>
          <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: C.us }} />Niebiescy: koledzy</li>
          <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: C.them }} />Czerwoni: rywale</li>
          <li className="flex items-center gap-2"><span className="h-0.5 w-5" style={{ background: C.ok }} />Zielona linia: podanie dojdzie</li>
          <li className="flex items-center gap-2"><span className="w-5 border-t-2 border-dashed" style={{ borderColor: C.bad }} />Czerwona przerywana: przecięte</li>
        </ul>
        <button onClick={fresh} className="mt-5 w-full rounded-2xl bw-grad py-4 text-base font-medium">Nowy układ</button>
      </div>
    </Overlay>
  );
}
