import { useEffect, useMemo, useRef, useState } from "react";
import { gradeAnswer, nextQuestion, summarizeQuiz, FIELD_H, FIELD_W, type OptionResult, type QuizAnswer, type QuizQuestion, type QuizRound, type World } from "../engine/sim";
import { localISO } from "../engine";
import { Overlay } from "../Overlay";
import { addQuizRounds } from "./quiz-store";
import { quizInsights } from "../engine/vision";
import { SITUATIONS } from "../engine/sim";

const ROUND = 5;
const TIME = 10;
const C = { us: "#2f6fb3", them: "#c8443f", gk: "#e0b23a", me: "#1d1d1f", ok: "#2e9e62", bad: "#c8443f" };
const GRADE_TEXT: Record<QuizAnswer["grade"], string> = { best: "Najlepsze zagranie", ok: "Bezpieczne, ale jest lepsze", bad: "Podanie przecięte", timeout: "Czas minął" };

/** Plansza z góry w chwili decyzji: kadr dopasowany do zawodników, tory podań widać dopiero po odpowiedzi. */
export function Board({ world, rated, best, reveal, onPick, picked, hideRivals }: { hideRivals?: boolean; world: World; rated: OptionResult[]; best: string; reveal: boolean; onPick: (id: string) => void; picked: string | null }) {
  const agents = world.agents;
  const me = agents.find((a) => a.id === "P")!;
  const xs = agents.map((a) => a.pos.x), ys = agents.map((a) => a.pos.y);
  const x0 = Math.max(0, Math.min(...xs) - 6), x1 = Math.min(FIELD_W, Math.max(...xs) + 6);
  const y0 = 0, y1 = FIELD_H;
  const w = x1 - x0, h = y1 - y0;
  return (
    <svg viewBox={`${x0} ${y0} ${w} ${h}`} className="w-full shrink-0 rounded-2xl" style={{ background: "#3f9a5b" }} role="img" aria-label="Układ zawodników w chwili decyzji">
      <rect x={0.3} y={0.3} width={FIELD_W - 0.6} height={FIELD_H - 0.6} fill="none" stroke="#ffffff88" strokeWidth={0.4} />
      <line x1={FIELD_W / 2} y1={0} x2={FIELD_W / 2} y2={FIELD_H} stroke="#ffffff88" strokeWidth={0.4} />
      {reveal && rated.map((r) => {
        const a = agents.find((x) => x.id === r.id)!;
        const col = r.kept ? C.ok : C.bad;
        return <line key={r.id} x1={me.pos.x} y1={me.pos.y} x2={a.pos.x} y2={a.pos.y} stroke={col} strokeWidth={r.id === best ? 1.1 : 0.55} strokeDasharray={r.kept ? undefined : "1.6 1.2"} opacity={0.95} />;
      })}
      {agents.filter((a) => !(hideRivals && a.team !== "us")).map((a) => {
        const mate = a.team === "us" && a.id !== "P";
        const tappable = mate && !reveal;
        const fill = a.id === "P" ? C.me : a.role === "GK" ? C.gk : a.team === "us" ? C.us : C.them;
        const isBest = reveal && a.id === best;
        return (
          <g key={a.id} onClick={tappable ? () => onPick(a.id) : undefined} style={{ cursor: tappable ? "pointer" : "default" }}>
            {tappable && <circle cx={a.pos.x} cy={a.pos.y} r={4.2} fill="transparent" />}
            {isBest && <circle cx={a.pos.x} cy={a.pos.y} r={3.6} fill="none" stroke="#fff" strokeWidth={0.6} />}
            {picked === a.id && <circle cx={a.pos.x} cy={a.pos.y} r={3.1} fill="none" stroke="#ffd23f" strokeWidth={0.7} />}
            <circle cx={a.pos.x} cy={a.pos.y} r={a.id === "P" ? 2.1 : 1.7} fill={fill} stroke="#fff" strokeWidth={0.35} />
            {(mate || a.id === "P") && <text x={a.pos.x} y={a.pos.y + 0.8} fontSize={2.2} fontWeight={700} textAnchor="middle" fill="#fff" style={{ pointerEvents: "none" }}>{a.number}</text>}
          </g>
        );
      })}
      <circle cx={world.ball.pos.x} cy={world.ball.pos.y} r={0.9} fill="#fff" stroke="#111" strokeWidth={0.25} />
    </svg>
  );
}

/** Szybki quiz IQ: 5 pytań po 10 s, bez grania. Wyniki zostają na urządzeniu (tylko rodzaj sytuacji i ocena). */
export function Quiz({ position, onClose }: { position?: string; onClose: () => void }) {
  const [n, setN] = useState(0);
  const [q, setQ] = useState<QuizQuestion>(() => nextQuestion(Math.floor(Math.random() * 1e6) + 1, position));
  const [answer, setAnswer] = useState<QuizAnswer | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [left, setLeft] = useState(TIME);
  const rounds = useRef<QuizRound[]>([]);
  const finished = n >= ROUND;
  const date = useMemo(() => localISO(), []);

  const resolve = (id: string | null) => {
    if (answer) return;
    const a = gradeAnswer(q, id);
    setPicked(id); setAnswer(a);
    rounds.current.push({ date, situation: q.situation, grade: a.grade });
  };

  useEffect(() => {
    if (answer || finished) return;
    setLeft(TIME);
    const t0 = performance.now();
    const id = setInterval(() => {
      const l = TIME - (performance.now() - t0) / 1000;
      if (l <= 0) { clearInterval(id); setLeft(0); resolve(null); } else setLeft(l);
    }, 100);
    return () => clearInterval(id);
  }, [q, answer, finished]); // eslint-disable-line react-hooks/exhaustive-deps

  const next = () => {
    if (n + 1 >= ROUND) { addQuizRounds(rounds.current); setN(ROUND); return; }
    setN(n + 1); setAnswer(null); setPicked(null);
    setQ(nextQuestion(Math.floor(Math.random() * 1e6) + 1, position, q.situation));
  };
  const again = () => { rounds.current = []; setN(0); setAnswer(null); setPicked(null); setQ(nextQuestion(Math.floor(Math.random() * 1e6) + 1, position)); };
  const summary = finished ? summarizeQuiz(rounds.current) : null;
  const nameOf = (id: string) => q.world.agents.find((a) => a.id === id)?.name ?? id;

  return (
    <Overlay>
      <div className="bw-sheet fixed inset-0 z-50 flex flex-col overflow-y-auto bg-card p-4 pb-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Quiz IQ</h2>
          <button onClick={onClose} className="text-sm text-muted">Zamknij</button>
        </div>
        {!finished && (
          <>
            <div className="mb-2 flex items-center justify-between text-xs text-muted">
              <span>Pytanie {n + 1} z {ROUND} · {q.title}</span>
              <span className="tabular-nums">{answer ? "" : `${Math.ceil(left)} s`}</span>
            </div>
            <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-hairline"><div className="h-full bg-accent" style={{ width: `${answer ? 100 : (left / TIME) * 100}%`, transition: "width 0.1s linear" }} /></div>
            <p className="mb-2 text-[17px] font-semibold leading-snug">{q.prompt}</p>
            <Board world={q.world} rated={q.rated} best={q.best} reveal={!!answer} onPick={(id) => resolve(id)} picked={picked} />
            {!answer && <p className="mt-2 text-xs text-muted">Dotknij kolegi, do którego zagrasz. Czarny z piłką to Ty (rola: {q.role}).</p>}
            {answer && (
              <div className="bw-rise mt-3">
                <p className="text-[17px] font-semibold" style={{ color: answer.grade === "best" || answer.grade === "ok" ? C.ok : C.bad }}>{GRADE_TEXT[answer.grade]}{answer.chosen ? `: ${nameOf(answer.chosen.id)}` : ""}</p>
                <p className="mt-1 text-sm text-muted">Zielone – piłka zostaje u nas przez 6 s, czerwone przerywane – przecięte. Biały obrys: najlepsza opcja ({nameOf(q.best)}).</p>
                <ol className="mt-3 space-y-2">
                  {answer.steps.map((s, i) => (
                    <li key={s.title} className="flex gap-3 rounded-2xl bg-canvas p-3.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bw-grad text-xs font-semibold tabular-nums">{i + 1}</span>
                      <span><span className="block text-[15px] font-semibold">{s.title}</span><span className="mt-0.5 block text-[14px] leading-snug">{s.text}</span></span>
                    </li>
                  ))}
                </ol>
                <button onClick={next} className="mt-4 w-full rounded-2xl bw-grad py-4 text-base font-medium">{n + 1 >= ROUND ? "Zobacz wynik" : "Następne pytanie"}</button>
              </div>
            )}
          </>
        )}
        {finished && summary && (
          <div className="bw-rise text-center">
            <p className="mt-6 text-[44px] font-semibold leading-none tabular-nums">{summary.points}<span className="text-xl font-normal text-muted"> / {summary.maxPoints}</span></p>
            <p className="mt-2 text-sm text-muted">{summary.safePct}% bezpiecznych podań, w tym {summary.bestPct}% najlepszych</p>
            <p className="mt-4 text-[15px] leading-snug">
              {summary.safePct >= 80 ? "Dobrze czytasz grę. Wróć jutro po kolejną rundę." : summary.safePct >= 50 ? "Jest nieźle. Zwróć uwagę, kto jest wolny za plecami presji." : "Zatrzymaj się na sekundę i sprawdź, które podania są przecięte, zanim zagrasz."}
            </p>
            <div className="mt-5 rounded-2xl bg-canvas p-4 text-left">
              <p className="mb-2 text-sm font-semibold">Wnioski</p>
              <ul className="space-y-2">{quizInsights(rounds.current, (id) => SITUATIONS.find((x) => x.id === id)?.title ?? id).map((t, i) => <li key={i} className="text-[14px] leading-snug">{t}</li>)}</ul>
              <p className="mb-1 mt-3 text-xs text-muted">Pytania po kolei:</p>
              <ul className="text-[14px]">{rounds.current.map((r, i) => <li key={i} className="flex justify-between py-0.5"><span>{i + 1}. {SITUATIONS.find((x) => x.id === r.situation)?.title ?? r.situation}</span><span style={{ color: r.grade === "best" || r.grade === "ok" ? C.ok : C.bad }}>{r.grade === "best" ? "najlepsze" : r.grade === "ok" ? "bezpieczne" : r.grade === "bad" ? "przecięte" : "brak czasu"}</span></li>)}</ul>
            </div>
            <button onClick={again} className="mt-6 w-full rounded-2xl bw-grad py-4 text-base font-medium">Jeszcze jedna runda</button>
            <button onClick={onClose} className="mt-2 w-full py-3 text-sm text-muted">Wróć do IQ</button>
          </div>
        )}
      </div>
    </Overlay>
  );
}
