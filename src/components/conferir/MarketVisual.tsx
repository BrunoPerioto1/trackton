import type { CSSProperties, ReactNode } from "react";
import {
  ArrowBendUpRight,
  Basketball,
  CheckCircle,
  Crosshair,
  Football,
  HandGrabbing,
  Hockey,
  MinusCircle,
  Question,
  SoccerBall,
  TennisBall,
  Trophy,
  Volleyball,
  XCircle,
  type Icon,
} from "@phosphor-icons/react";
import type { SettlementLeg } from "@/api/routes/get-settlement";
import { usePerformanceColor } from "@/hooks/use-performance-color";
import { shortMarket } from "@/lib/tip-market";
import { beforeLine, legSentence, orderedLegs, slotCount, topTwo, unitLabel, usesBar } from "@/lib/market-visual";
import { cn } from "@/lib/utils";

// Os desenhos do "Por quê": um objeto por unidade que saiu, o traço na linha da
// aposta e o vazado no que faltou. Tudo aria-hidden: a frase ao lado diz o mesmo.

type Visual = NonNullable<SettlementLeg["visual"]>;
type Count = Extract<Visual, { kind: "count" }>;

// Cor do objeto real, igual nos dois temas.
const YELLOW = "#FBBF24";
const RED = "#EF4444";
const ORANGE = "#F08A3C";
const WHITE = "#F4F4F5";
const BROWN = "#C98A5B";
const INK = "#1B1208";

function unitStyle(unit: string, sport: string | null): { fill: string; Glyph: Icon; small?: boolean } {
  if (unit === "goals" && sport === "hockey") return { fill: WHITE, Glyph: Hockey };
  if (unit === "goals" && sport === "handball") return { fill: ORANGE, Glyph: Volleyball };
  if (unit === "assists") return { fill: sport === "basketball" ? ORANGE : WHITE, Glyph: ArrowBendUpRight, small: true };
  if (unit === "shots" || unit === "shotsOnTarget") return { fill: WHITE, Glyph: Crosshair };
  if (unit === "steals" || unit === "blocks") return { fill: ORANGE, Glyph: HandGrabbing, small: true };
  if (sport === "basketball") return { fill: ORANGE, Glyph: Basketball };
  if (sport === "american football") return { fill: BROWN, Glyph: Football };
  if (sport === "tennis") return { fill: YELLOW, Glyph: TennisBall };
  return { fill: WHITE, Glyph: SoccerBall };
}

const DASH = { fill: "none", stroke: "var(--dk-text3)", strokeWidth: 1.6, strokeDasharray: "4 3" };

function Unit({ unit, sport, missing, red }: { unit: string; sport: string | null; missing?: boolean; red?: boolean }) {
  let shape: ReactNode;
  if (unit === "cards" || unit === "yellowCards") {
    shape = <rect x="5.5" y="1" width="21" height="30" rx="4" {...(missing ? DASH : { fill: red ? RED : YELLOW })} />;
  } else if (unit === "corners") {
    const flag = "M8 30V3l18 8-18 8";
    shape = <path d={flag} strokeLinejoin="round" strokeLinecap="round" {...(missing ? DASH : { fill: "color-mix(in srgb, var(--color-accent-text) 30%, transparent)", stroke: "var(--color-accent-text)", strokeWidth: 2.2 })} />;
  } else if (missing) {
    shape = <circle cx="16" cy="16" r="14.5" {...DASH} />;
  } else {
    const { fill, Glyph, small } = unitStyle(unit, sport);
    const size = small ? 19 : 28;
    shape = (
      <>
        <circle cx="16" cy="16" r="15" fill={fill} stroke="var(--dk-line)" />
        {unit === "threes" ? (
          <text x="16" y="22" textAnchor="middle" fontSize="17" fontWeight="700" fill={INK}>3</text>
        ) : (
          <Glyph x={(32 - size) / 2} y={(32 - size) / 2} size={size} color={INK} />
        )}
      </>
    );
  }
  return <svg viewBox="0 0 32 32" className="block w-full">{shape}</svg>;
}

const Mark = () => <span className="w-0.5 shrink-0 self-stretch rounded-full bg-ink2" />;

/** Fileira única: encolhe junto com o espaço em vez de quebrar linha. */
function Units({ v, compact }: { v: Count; compact?: boolean }) {
  const total = slotCount(v);
  const mark = beforeLine(v);
  const many = total > 10;
  const size = compact ? (many ? 15 : 20) : many ? 20 : 30;
  const gap = many || compact ? 4 : 7;
  // Cada vermelho vale 2: são as últimas unidades da fileira.
  const reds = (v.reds ?? 0) * 2;
  const slots = Array.from({ length: total }, (_, i) => (
    <span key={i} className="min-w-0" style={{ flex: `0 1 ${size}px` }}>
      <Unit unit={v.unit} sport={v.sport} missing={i >= v.value} red={i < v.value && i >= v.value - reds} />
    </span>
  ));
  slots.splice(Math.min(mark, total), 0, <Mark key="linha" />);
  return (
    <div className={cn("flex max-w-full items-center", compact ? "py-0.5" : "py-1")} style={{ gap, width: total * (size + gap) + 2, minHeight: size * 1.6 }}>
      {slots}
    </div>
  );
}

/** Sets e mapas são numerados: dá pra apontar qual decidiu. */
function Numbered({ v, tone, compact }: { v: Count; tone: string; compact?: boolean }) {
  const total = Math.max(v.value, Math.ceil(v.line));
  const mark = beforeLine(v);
  const tiles = Array.from({ length: total }, (_, i) => {
    const played = i < v.value;
    const decisive = played && i >= mark;
    return (
      <span
        key={i}
        className={cn(
          "grid place-items-center rounded-lg font-semibold tabular-nums",
          compact ? "size-7 text-[12px]" : "size-9 text-[14px]",
          !played ? "border border-dashed border-ink3 text-ink3" : !decisive && "bg-surface2",
        )}
        style={decisive ? { background: tone, color: "var(--color-bg, #09090b)" } : undefined}
      >
        {i + 1}º
      </span>
    );
  });
  tiles.splice(Math.min(mark, total), 0, <Mark key="linha" />);
  return <div className={cn("flex items-center gap-1.5", compact ? "h-9" : "h-[52px]")}>{tiles}</div>;
}

function Bar({ value, line, fill, className }: { value: number; line: number; fill: string; className?: string }) {
  const max = Math.max(value, line, 1) * 1.25;
  const pct = (n: number): CSSProperties["width"] => `${(Math.max(n, 0) / max) * 100}%`;
  return (
    <div className={cn("relative h-7", className)}>
      <span className="absolute inset-x-0 top-2 h-3 rounded-full bg-surface2" />
      <span className="absolute left-0 top-2 h-3 rounded-full" style={{ width: pct(value), background: fill }} />
      <span className="absolute inset-y-0 w-0.5 rounded-full bg-foreground" style={{ left: pct(line) }} />
    </div>
  );
}

const team = (won: boolean) => cn("w-28 shrink-0 truncate text-[14px]", won ? "font-semibold" : "text-ink2");
const br = (n: number) => String(n).replace(".", ",");

function ScoreRows({ v }: { v: Extract<Visual, { kind: "score" }> }) {
  const rows = [
    { side: "HOME", name: v.home, n: v.homeScore, other: v.awayScore },
    { side: "AWAY", name: v.away, n: v.awayScore, other: v.homeScore },
  ];
  // Gol, escanteio e cartão se contam no olho; ponto, set e placar alto, não.
  const drawn = /^(goals|corners|cards|shots|shotsOnTarget)$/.test(v.unit) && Math.max(v.homeScore, v.awayScore) <= 12;
  return (
    <div className="w-full max-w-[380px] space-y-2">
      {rows.map((r) => (
        <div key={r.side} className="flex min-h-7 items-center gap-3">
          <span className={team(r.n > r.other)}>{r.name}</span>
          <span className={cn("w-9 shrink-0 text-[20px] font-bold leading-none tabular-nums", r.n <= r.other && "text-ink3")}>{r.n}</span>
          {v.handicap?.side === r.side && v.handicap.line !== 0 && (
            <span className="shrink-0 rounded-md bg-surface2 px-2 py-0.5 text-[12px] font-semibold tabular-nums">
              {v.handicap.line > 0 ? "+" : "−"}{br(Math.abs(v.handicap.line))}
            </span>
          )}
          {drawn && (
            <span className="flex min-w-0 flex-1 gap-1">
              {Array.from({ length: r.n }, (_, i) => (
                <span key={i} className="min-w-0" style={{ flex: "0 1 22px" }}><Unit unit={v.unit} sport={v.sport} /></span>
              ))}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function Drawing({ leg, compact }: { leg: SettlementLeg; compact?: boolean }) {
  const color = usePerformanceColor();
  const v = leg.visual;
  if (!v) return null;
  if (v.kind === "count") {
    if (usesBar(v)) {
      const { fill } = unitStyle(v.unit, v.sport);
      return <Bar value={v.value} line={v.line} fill={fill === WHITE ? "var(--color-accent-text)" : fill} className={compact ? "w-36" : "w-[300px] max-w-full"} />;
    }
    if (v.unit === "sets" || v.unit === "maps") {
      return <Numbered v={v} compact={compact} tone={color(leg.outcome === "LOST" || leg.outcome === "HALF_LOST" ? -1 : 1)} />;
    }
    return <Units v={v} compact={compact} />;
  }
  if (v.kind === "winner") {
    return (
      <span className="flex items-center gap-2.5">
        <Trophy size={compact ? 20 : 30} weight="fill" color={YELLOW} className="shrink-0" />
        <span className={cn("font-semibold", compact ? "text-[14px]" : "text-[20px]")}>{v.who}</span>
      </span>
    );
  }
  if (v.kind === "score") {
    if (compact) return <span className="text-[18px] font-bold tabular-nums">{v.homeScore} x {v.awayScore}</span>;
    return <ScoreRows v={v} />;
  }
  if (v.kind === "periods") {
    return (
      <div className={cn("space-y-1.5", compact && "text-right")}>
        {v.rows.map((r) => (
          <div key={r.label} className="flex items-center justify-end gap-3">
            <span className="w-20 text-left text-[13px] text-ink2">{r.label}</span>
            <span className={cn("font-bold tabular-nums", compact ? "text-[14px]" : "text-[20px] leading-7")}>{r.homeScore} x {r.awayScore}</span>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className={cn("space-y-2", compact ? "w-36" : "w-[300px] max-w-full")}>
      {topTwo(v.values).map((m) => (
        <div key={m.unit}>
          <div className="flex justify-between text-[13px]">
            <span className="text-ink2 first-letter:uppercase">{unitLabel(m.unit, 2)}</span>
            <span className="font-semibold tabular-nums">{m.value}</span>
          </div>
          <Bar value={m.value} line={10} fill={ORANGE} />
        </div>
      ))}
    </div>
  );
}

const STATUS = {
  WON: { Glyph: CheckCircle, sign: 1, label: "Ganhou" },
  HALF_WON: { Glyph: CheckCircle, sign: 1, label: "Meio ganha" },
  LOST: { Glyph: XCircle, sign: -1, label: "Perdeu" },
  HALF_LOST: { Glyph: XCircle, sign: -1, label: "Meio perdida" },
  VOID: { Glyph: MinusCircle, sign: 0, label: "Anulada" },
  UNKNOWN: { Glyph: Question, sign: 0, label: "Sem resultado" },
} as const;

function LegRow({ leg, sport }: { leg: SettlementLeg; sport: string | null }) {
  const color = usePerformanceColor();
  const { Glyph, sign, label } = STATUS[leg.outcome];
  const sentence = legSentence(leg);
  return (
    <li className="flex items-start gap-3 border-t border-line py-3.5 first:border-t-0">
      <Glyph size={20} className="mt-px shrink-0 text-ink3" style={sign ? { color: color(sign) } : undefined} aria-label={label} />
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-5 gap-y-2">
        <div className="min-w-[180px] flex-1">
          <p className="break-words text-[14px] font-semibold">{leg.title ? shortMarket(leg.title, sport) : sentence}</p>
          <p className="mt-0.5 break-words text-[13px] tabular-nums text-ink3">
            {[leg.title && sentence, leg.game].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="max-w-full" aria-hidden="true"><Drawing leg={leg} compact /></div>
      </div>
    </li>
  );
}

/** O "Por quê" desenhado. Quem chama confere `hasVisual` e cai no texto sem ele. */
export function MarketVisual({ legs, market, sport = null, score }: { legs: SettlementLeg[]; market: string; sport?: string | null; score: string | null }) {
  if (legs.length > 1) {
    return (
      <ul>
        {orderedLegs(legs).map((leg, i) => <LegRow key={i} leg={leg} sport={sport} />)}
      </ul>
    );
  }
  const [leg] = legs;
  return (
    <div className="flex flex-wrap items-center gap-x-7 gap-y-3 py-2">
      <div className="max-w-full" aria-hidden="true"><Drawing leg={leg} /></div>
      <div className="min-w-[200px] flex-1">
        <p className="break-words text-[15px] font-semibold tabular-nums">{legSentence(leg, market)}</p>
        {score && <p className="mt-0.5 break-words text-[13px] tabular-nums text-ink3">{score}</p>}
      </div>
    </div>
  );
}
