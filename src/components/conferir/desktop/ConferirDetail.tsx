import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarX, CaretDown, CaretUp, Check, HandPalm, X } from "@phosphor-icons/react";
import { DK_PRIMARY, DK_SECONDARY } from "@/components/desktop/styles";
import { usePerformanceColor } from "@/hooks/use-performance-color";
import { ResultIdEnum } from "@/api/routes/result-id";
import type { SettlementReviewItem, SettlementSuggestion } from "@/api/routes/get-settlement";
import { aguardandoResultado, explicacaoLegivel, lucroSugerido, motivoCurto, selecoesDe } from "@/lib/settlement-view";
import { formatDate, formatMoney, formatTime, houseDisplayName } from "@/lib/format";
import { cn } from "@/lib/utils";
import { oddLabel } from "@/components/apostas/desktop/bet-display";
import { marketText } from "@/lib/bet-legs";
import { hasVisual } from "@/lib/market-visual";
import { MarketVisual } from "../MarketVisual";
import { explanationParts, scoreLine, VERDICT, verdictOf } from "./conferir-display";

export interface NavProps {
  position: number;
  total: number;
  onPrev?: () => void;
  onNext?: () => void;
}

const NAV = "grid size-8 place-items-center rounded-md text-ink2 hover:bg-surface2 hover:text-foreground disabled:opacity-35";

/** Corpo rola; contador em cima, ações presas embaixo à direita. */
function Frame({ kind, position, total, onPrev, onNext, children, actions, inert }: NavProps & { kind: string; children: ReactNode; actions: ReactNode; inert?: boolean }) {
  const tabIndex = inert ? -1 : undefined;
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-6 xl:px-9">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[13px] tabular-nums text-ink3">{kind} {position} de {total}</p>
          <div className="flex gap-1">
            <button type="button" className={NAV} disabled={!onPrev} onClick={onPrev} aria-label="Anterior" tabIndex={tabIndex}><CaretUp size={14} /></button>
            <button type="button" className={NAV} disabled={!onNext} onClick={onNext} aria-label="Próxima" tabIndex={tabIndex}><CaretDown size={14} /></button>
          </div>
        </div>
        {children}
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 px-6 py-6 xl:px-9">{actions}</div>
    </div>
  );
}

function Title({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <>
      <h2 className="mt-6 break-words text-[24px] font-semibold leading-tight tracking-tight">{title}</h2>
      <p className="mt-1.5 text-[13px] tabular-nums text-ink3">{subtitle}</p>
    </>
  );
}

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-6 border-b border-line py-3.5 last:border-b-0">
      <dt className="shrink-0 text-[13px] text-ink3">{label}</dt>
      <dd className="min-w-0 break-words text-right text-[13px] font-medium tabular-nums">{children}</dd>
    </div>
  );
}

export function SuggestionDetailDesktop({
  suggestion: s,
  busy,
  onConfirm,
  onReject,
  inert,
  ...nav
}: NavProps & { suggestion: SettlementSuggestion; busy: boolean; onConfirm: () => void; onReject: () => void; inert?: boolean }) {
  const color = usePerformanceColor();
  const verdict = verdictOf(s);
  const tone = verdict.sign ? color(verdict.sign) : undefined;
  const { rotulo, itens } = selecoesDe(s);
  const found = explanationParts(s.explanation ?? "");
  const value = verdict.sign ? formatMoney(lucroSugerido(s), { signed: true }) : formatMoney(s.stake);
  const tabIndex = inert ? -1 : undefined;
  const score = s.homeScore != null && s.awayScore != null ? scoreLine(s) : null;
  const drawn = hasVisual(s.legs) ? s.legs : null;
  const multiple = drawn && drawn.length > 1;
  return (
    <Frame
      {...nav}
      kind="Proposta"
      inert={inert}
      actions={
        <>
          <button type="button" disabled={busy} onClick={onReject} tabIndex={tabIndex} className={cn(DK_SECONDARY, "h-10 px-5")}>
            <X size={14} /> Recusar
          </button>
          <button type="button" disabled={busy} onClick={onConfirm} tabIndex={tabIndex} className={cn(DK_PRIMARY, "h-10 px-5")}>
            <Check size={14} weight="bold" /> Confirmar {verdict.label.toLowerCase()}
          </button>
        </>
      }
    >
      <Title
        title={multiple ? `Múltipla · ${drawn.length} seleções` : marketText(s)}
        subtitle={[s.game, s.eventStartAt && `${formatDate(s.eventStartAt)} ${formatTime(s.eventStartAt)}`, s.houseName && houseDisplayName(s.houseName), `odd ${oddLabel(s.odd)}`, formatMoney(s.stake, { cents: "auto" })]
          .filter(Boolean)
          .join(" · ")}
      />
      <div
        className={cn("mt-7 flex flex-wrap items-center justify-between gap-4 rounded-xl px-6 py-5", !tone && "bg-surface2")}
        style={tone ? { background: `color-mix(in srgb, ${tone} 10%, transparent)` } : undefined}
      >
        <div>
          <p className="text-[12px] text-ink3">O placar diz</p>
          <p className="text-[22px] font-semibold" style={{ color: tone }}>{verdict.label}</p>
        </div>
        <div className="text-right">
          {!verdict.sign && <p className="text-[12px] text-ink3">Devolvido</p>}
          <p className="text-[30px] font-semibold leading-none tabular-nums" style={{ color: tone }}>{value}</p>
        </div>
      </div>

      <h3 className="mt-8 text-[14px] font-semibold">Por quê</h3>
      {drawn ? (
        <div className="mt-2">
          <MarketVisual legs={drawn} market={s.market} sport={s.sport} score={score} />
          {/* O texto da casa continua à mão pra conferir a leitura das seleções. */}
          {multiple && (
            <p className="border-t border-line py-3.5 text-[13px] text-ink3">
              {score && <span className="block tabular-nums">{score}</span>}
              <span className="block break-words">Aposta: {s.market}</span>
            </p>
          )}
        </div>
      ) : (
      <dl className="mt-1">
        <Line label="A aposta pedia">
          {rotulo && <span className="block text-ink3">{rotulo}</span>}
          {itens.map((item, i) => <span key={i} className="block">{item}</span>)}
        </Line>
        {found.length > 0 && (
          <Line label="O jogo teve">{found.map((item, i) => <span key={i} className="block">{item}</span>)}</Line>
        )}
        {score && <Line label="Placar final">{score}</Line>}
      </dl>
      )}
    </Frame>
  );
}

const CHOICES = [ResultIdEnum.WON, ResultIdEnum.LOST, ResultIdEnum.CANCELED] as const;
const profitOf = (b: SettlementReviewItem, resultId: ResultIdEnum) =>
  resultId === ResultIdEnum.WON ? Number(b.stake) * (Number(b.odd) - 1) : resultId === ResultIdEnum.LOST ? -Number(b.stake) : 0;

export function ManualDetailDesktop({
  bet: b,
  choice,
  onChoice,
  busy,
  onSettle,
  ...nav
}: NavProps & { bet: SettlementReviewItem; choice: ResultIdEnum | null; onChoice: (r: ResultIdEnum) => void; busy: boolean; onSettle: () => void }) {
  const color = usePerformanceColor();
  const waiting = aguardandoResultado(b);
  const text = explicacaoLegivel(b.explanation);
  const chosen = choice != null ? VERDICT[choice as keyof typeof VERDICT] : null;
  return (
    <Frame
      {...nav}
      kind="Aposta"
      actions={
        <>
          <button type="button" disabled={!nav.onNext} onClick={nav.onNext} className={cn(DK_SECONDARY, "h-10 px-5")}>Pular</button>
          <button type="button" disabled={busy || !chosen} onClick={onSettle} className={cn(DK_PRIMARY, "h-10 px-5")}>
            {chosen ? <><Check size={14} weight="bold" /> Liquidar como {chosen.label.toLowerCase()}</> : "Escolha como terminou"}
          </button>
        </>
      }
    >
      <Title
        title={marketText(b)}
        subtitle={[b.game, b.eventStartAt && `${formatDate(b.eventStartAt)} ${formatTime(b.eventStartAt)}`, b.houseName && houseDisplayName(b.houseName), `odd ${oddLabel(Number(b.odd))}`, formatMoney(Number(b.stake), { cents: "auto" })]
          .filter(Boolean)
          .join(" · ")}
      />
      <div className={cn("mt-7 flex gap-3 rounded-xl px-5 py-4", waiting ? "bg-surface2" : "bg-warn-soft")}>
        {waiting ? <CalendarX size={18} className="mt-px shrink-0 text-ink2" /> : <HandPalm size={18} weight="fill" className="mt-px shrink-0 text-warning" />}
        <div className="min-w-0 text-[13px]">
          <p className="font-semibold">{waiting ? "Ainda sem resultado" : "O bot não conseguiu fechar essa"}</p>
          <p className="mt-0.5 leading-relaxed text-ink2">
            {waiting ? `${motivoCurto(b)}. Se você já sabe como terminou, pode liquidar.` : text || motivoCurto(b)}
          </p>
        </div>
      </div>

      <h3 className="mt-8 text-[14px] font-semibold">Como terminou?</h3>
      <div role="radiogroup" aria-label="Como terminou" className="mt-3 grid grid-cols-3 gap-2">
        {CHOICES.map((resultId) => {
          const option = VERDICT[resultId];
          const active = choice === resultId;
          const tone = option.sign ? color(option.sign) : "var(--color-text)";
          return (
            <button
              key={resultId}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChoice(resultId)}
              className={cn("rounded-md border px-3.5 py-3 text-left", !active && "border-line hover:bg-surface2")}
              style={active ? { borderColor: tone, background: `color-mix(in srgb, ${tone} 10%, transparent)`, color: tone } : undefined}
            >
              <span className="block text-[14px] font-semibold">{option.label}</span>
              <span className={cn("block text-[12px] tabular-nums", !active && "text-ink3")}>{formatMoney(profitOf(b, resultId), { signed: option.sign !== 0 })}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-[13px] text-ink3">
        Cashout ou meio green?{" "}
        <Link
          to={`/bets?status=${ResultIdEnum.PENDING}&period=tudo&q=${encodeURIComponent(b.game)}`}
          className="inline-flex items-center gap-0.5 text-accent-text hover:underline"
        >
          Abrir em Apostas <ArrowUpRight size={12} />
        </Link>
      </p>
      {selecoesDe(b).itens.length > 1 && (
        <dl className="mt-6">
          <Line label={selecoesDe(b).rotulo ?? "Seleções"}>
            {selecoesDe(b).itens.map((item, i) => <span key={i} className="block">{item}</span>)}
          </Line>
        </dl>
      )}
    </Frame>
  );
}

/** Painel com várias marcadas: mostra o que vai ser gravado antes do clique. */
export function SelectionDetail({
  title,
  total,
  rows,
  onClear,
  actions,
}: {
  title: string;
  total: { label: string; value: string; tone?: string };
  rows: { id: number; title: string; subtitle: string; value: string; tone?: string }[];
  onClear: () => void;
  actions: ReactNode;
}) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-8 xl:px-9">
        <h2 className="text-[24px] font-semibold tracking-tight">{title}</h2>
        <p className="mt-1.5 text-[13px] text-ink3">Confira antes de confirmar. Nada é gravado até você clicar.</p>
        <div
          className={cn("mt-7 flex flex-wrap items-center justify-between gap-4 rounded-xl px-6 py-5", !total.tone && "bg-surface2")}
          style={total.tone ? { background: `color-mix(in srgb, ${total.tone} 10%, transparent)` } : undefined}
        >
          <p className="text-[13px] text-ink2">{total.label}</p>
          <p className="text-[28px] font-semibold tabular-nums" style={{ color: total.tone }}>{total.value}</p>
        </div>
        <ul className="mt-6 divide-y divide-line">
          {rows.map((row) => (
            <li key={row.id} className="flex items-center justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium">{row.title}</p>
                <p className="truncate text-[12px] text-ink3">{row.subtitle}</p>
              </div>
              <span className="shrink-0 text-[13px] font-semibold tabular-nums" style={{ color: row.tone }}>{row.value}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-6 py-6 xl:px-9">
        <button type="button" onClick={onClear} className={cn(DK_SECONDARY, "h-10")}>Limpar seleção</button>
        <div className="flex flex-wrap gap-2">{actions}</div>
      </div>
    </div>
  );
}
