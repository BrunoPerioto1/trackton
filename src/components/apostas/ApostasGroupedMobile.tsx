import { useRef, type TouchEvent } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ApostasDaySkeleton } from "./ApostasMobileSkeleton";
import { SelectSlot } from "@/components/ui/sheet-parts";
import { SwipeBackdrop } from "@/components/ui/swipe-backdrop";
import { SelectionTopBar } from "@/components/layout/MobileHeader";
import { cn } from "@/lib/utils";
import { AnimatedSignedCurrency } from "@/components/ui/animated-currency";
import { mapResultToStatus, settledProfit, statusLabel } from "@/lib/bet-status";
import { betDate, type MonthGroup } from "@/lib/bet-grouping";
import { shortLegs, singleGameMarket } from "@/lib/bet-legs";
import { groupSameGame } from "@/lib/bet-same-game";
import { formatMoney, formatOdd, formatTime, houseDisplayName } from "@/lib/format";
import { tapHaptic } from "@/lib/haptics";
import { type BetItem, ResultIdEnum } from "@/api/routes/get-bets";
import type { BulkSelection } from "@/hooks/apostas/use-bulk-selection";
import { useLongPress } from "@/hooks/apostas/use-long-press";
import { useSwipeActions } from "@/hooks/use-swipe-actions";
import { stagger } from "@/lib/motion";
import { BetLegList, MultiTitle } from "./BetLegs";
import { ReturnValue } from "./ReturnValue";

interface ApostasGroupedMobileProps {
  groups: MonthGroup[];
  selection: BulkSelection;
  isMonthOpen: (key: string) => boolean;
  onToggleMonth: (key: string) => void;
  onOpenDetail: (aposta: BetItem) => void;
  /** Deslizar a aposta aberta: → Ganha, ← Perdida. */
  onSwipeResult?: (id: number, resultId: ResultIdEnum) => void;
}

/**
 * Direita da linha: verde ganhou, vermelho perdeu, azul aberta. O "aberta"
 * mora dentro do ReturnValue pra ele não remontar ao liquidar: assim o lucro
 * corre do zero até o valor, como antes da tela enxuta.
 */
function BetOutcome({ bet }: { bet: BetItem }) {
  return (
    <ReturnValue
      aposta={bet}
      className="shrink-0 text-[17px] font-semibold"
      pending={<span className="shrink-0 text-base font-medium text-accent-text">aberta</span>}
    />
  );
}

/** Título do bloco: o jogo, ou "Múltipla" com a contagem. */
function GameTitle({ bet }: { bet: BetItem }) {
  const legs = shortLegs(bet);
  if (legs) return <MultiTitle count={legs.count} className="min-w-0 text-lg font-semibold" />;
  return <p className="min-w-0 truncate text-lg font-semibold">{bet.game}</p>;
}

/**
 * Uma aposta dentro do bloco do jogo: mercado em cima, "Br365 · @2.50 · R$ 30"
 * embaixo. Deslizar (mesmo gesto de Tips) liquida a aposta aberta: → Ganha,
 * ← Perdida. A já liquidada não desliza: corrigir resultado é pelo detalhe.
 */
function BetLine({
  bet,
  selection,
  onOpen,
  onSwipeResult,
}: {
  bet: BetItem;
  selection: BulkSelection;
  onOpen: () => void;
  onSwipeResult?: (id: number, resultId: ResultIdEnum) => void;
}) {
  const selected = selection.isSelected(bet.id);
  const legs = shortLegs(bet);
  // Segurar uma aposta entra no modo seleção já com ela marcada.
  const longPress = useLongPress(() => {
    tapHaptic();
    selection.enter(bet.id);
  });

  const swipeable = !!onSwipeResult && !selection.selectionMode && mapResultToStatus(bet) === "pendente";
  const rowRef = useRef<HTMLDivElement>(null);
  // O click que o navegador solta ao fim do deslize abriria o detalhe.
  const ignoreNextClick = useRef(false);
  const swipe = useSwipeActions({
    cardRef: rowRef,
    enabled: swipeable,
    onRight: () => onSwipeResult?.(bet.id, ResultIdEnum.WON),
    onLeft: () => onSwipeResult?.(bet.id, ResultIdEnum.LOST),
  });

  const meta = [bet.houseName ? houseDisplayName(bet.houseName) : null, `@${formatOdd(bet.odd, { decimals: 2 })}`, formatMoney(Number(bet.stake), { cents: "auto" })]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className="relative overflow-hidden">
      <SwipeBackdrop dir={swipe.dir} labelRef={swipe.labelRef} right={statusLabel.ganha} left={statusLabel.perdida} />
      <div
        ref={rowRef}
        role={selection.selectionMode ? "checkbox" : "button"}
        aria-checked={selection.selectionMode ? selected : undefined}
        tabIndex={0}
        onClick={() => {
          if (ignoreNextClick.current) {
            ignoreNextClick.current = false;
            return;
          }
          if (selection.selectionMode) selection.toggle(bet.id);
          else onOpen();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (selection.selectionMode) selection.toggle(bet.id);
            else onOpen();
          }
        }}
        onTouchStart={(e: TouchEvent) => {
          ignoreNextClick.current = false;
          longPress.onTouchStart();
          swipe.onTouchStart(e);
        }}
        onTouchMove={(e: TouchEvent) => {
          longPress.onTouchMove();
          swipe.onTouchMove(e);
        }}
        onTouchEnd={() => {
          longPress.onTouchEnd();
          if (swipe.onTouchEnd()) ignoreNextClick.current = true;
        }}
        onTouchCancel={() => {
          longPress.onTouchCancel();
          swipe.onTouchCancel();
        }}
        className={cn(
          "press relative flex select-none items-center gap-3.5 px-5 py-3.5",
          // Fundo próprio: sem ele o verde/vermelho do deslize vaza por trás do texto.
          selected ? "bg-accent/[0.1]" : "bg-card",
          // Gesto de lado é nosso; de cima pra baixo continua do navegador.
          swipeable && "touch-pan-y",
        )}
      >
        <SelectSlot show={selection.selectionMode} checked={selected} />
        <div className="min-w-0 flex-1">
          {legs ? (
            <BetLegList legs={legs} className="mb-2 text-[15px] leading-snug" />
          ) : (
            <p className="text-[17px] leading-snug text-foreground">{singleGameMarket(bet.market, bet.sport)}</p>
          )}
          <p className="mt-0.5 truncate text-[15px] text-zinc-500 tabular-nums">{meta}</p>
        </div>
        <BetOutcome bet={bet} />
      </div>
    </div>
  );
}

/**
 * Lista do celular, enxuta: mês e dia com o lucro de cada um, e as apostas do
 * mesmo jogo juntas num bloco, com o horário uma vez por jogo.
 */
export function ApostasGroupedMobile({ groups, selection, isMonthOpen, onToggleMonth, onOpenDetail, onSwipeResult }: ApostasGroupedMobileProps) {
  const loadedIds = groups.flatMap((m) => m.weeks.flatMap((w) => w.days.flatMap((d) => d.bets.map((b) => b.id))));

  return (
    <div>
      {selection.selectionMode && (
        <SelectionTopBar
          count={selection.selected.size}
          total={loadedIds.length}
          onClose={selection.clear}
          onToggleAll={() => selection.toggleMany(loadedIds)}
        />
      )}
      <div className="space-y-7">
        {groups.map((month) => {
          const isOpen = isMonthOpen(month.key);
          return (
            <section key={month.key} className="space-y-4">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => onToggleMonth(month.key)}
                className="flex w-full items-center justify-between gap-3 px-1 text-left animate-rise stagger"
              >
                <span className={cn("truncate text-[22px] font-semibold capitalize tracking-tight", !isOpen && "text-zinc-400")}>{month.label}</span>
                <AnimatedSignedCurrency value={month.total} className="shrink-0 text-lg font-semibold" />
              </button>

              {isOpen && month.loading && month.weeks.length === 0 && (
                <div aria-busy="true" aria-label="Carregando apostas do mês">
                  <ApostasDaySkeleton />
                </div>
              )}

              {isOpen &&
                month.weeks
                  .flatMap((week) => week.days)
                  .map((day, dayIndex) => {
                    const total = day.bets.reduce((sum, bet) => sum + settledProfit(bet), 0);
                    return (
                      // Cascata dos cards antigos (BetCardMobile): cada dia um degrau.
                      <section key={day.key} aria-label={day.label} className="space-y-3 animate-rise stagger [contain-intrinsic-size:auto_320px] [content-visibility:auto]" style={stagger(dayIndex + 1)}>
                        <div className="flex items-center justify-between px-1">
                          <h3 className="text-sm font-medium uppercase tracking-[0.08em] text-zinc-500">
                            {`${format(betDate(day.bets[0]), "EEEE", { locale: ptBR }).slice(0, 3)}, ${format(betDate(day.bets[0]), "dd MMM", { locale: ptBR })}`}
                          </h3>
                          <AnimatedSignedCurrency value={total} className="text-[15px] font-semibold" />
                        </div>
                        {groupSameGame(day.bets).map((game) => (
                          <div key={game[0].id} className="overflow-hidden rounded-2xl bg-card">
                            <div className="flex items-baseline justify-between gap-3 px-5 pb-1 pt-4">
                              <GameTitle bet={game[0]} />
                              <span className="shrink-0 text-[15px] tabular-nums text-zinc-500">{formatTime(betDate(game[0]))}</span>
                            </div>
                            <div className="divide-y divide-foreground/[0.06]">
                              {game.map((bet) => (
                                <BetLine key={bet.id} bet={bet} selection={selection} onOpen={() => onOpenDetail(bet)} onSwipeResult={onSwipeResult} />
                              ))}
                            </div>
                          </div>
                        ))}
                      </section>
                    );
                  })}
            </section>
          );
        })}
      </div>
    </div>
  );
}
