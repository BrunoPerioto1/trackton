import { SelectCheckButton } from "@/components/ui/select-check";
import { AnimatedSignedCurrency } from "@/components/ui/animated-currency";
import { type BetItem } from "@/api/routes/get-bets";
import { betDate, groupCheckState, type DayGroup } from "@/lib/bet-grouping";
import { groupSameGame } from "@/lib/bet-same-game";
import { betLegs } from "@/lib/bet-legs";
import { mapResultToStatus, statusLabel } from "@/lib/bet-status";
import { formatMoney, formatTime, houseDisplayName } from "@/lib/format";
import type { BulkSelection } from "@/hooks/apostas/use-bulk-selection";
import { cn } from "@/lib/utils";
import { dayTitle, gameTitle, marketLine, oddLabel, resultCell } from "./bet-display";

// Hora/círculo, mercado, casa, odd, valor, resultado. A mesma grade no esqueleto.
// Com o card largo as colunas dividem a sobra, em vez de se apertarem à direita.
export const BET_TABLE = "[container-type:inline-size]";
export const BET_COLUMNS = cn(
  "grid grid-cols-[40px_minmax(0,1fr)_88px_44px_72px_96px] items-center gap-x-3 px-6",
  "[@container_(min-width:820px)]:grid-cols-[40px_minmax(0,2.6fr)_minmax(0,1fr)_minmax(0,0.5fr)_minmax(0,0.8fr)_minmax(0,0.9fr)] [@container_(min-width:820px)]:gap-x-4",
);
export const BET_ROW = "h-11";
export const BET_GAME = "border-t border-line pb-2 pt-3 first:border-t-0";

interface ListProps {
  selection: BulkSelection;
  orderedIds: number[];
  openId: number | null;
  onOpen: (bet: BetItem) => void;
}

function BetRow({ bet, selection, orderedIds, openId, onOpen }: ListProps & { bet: BetItem }) {
  const selected = selection.isSelected(bet.id);
  const active = selected || (!selection.selectionMode && openId === bet.id);
  const result = resultCell(bet);
  const market = marketLine(bet);

  const select = (shiftKey: boolean) => {
    if (shiftKey) selection.selectRange(orderedIds, bet.id);
    else if (!selection.selectionMode) selection.enter(bet.id);
    else selection.toggle(bet.id);
  };
  const activate = (shiftKey: boolean) => {
    if (selection.selectionMode || shiftKey) select(shiftKey);
    else onOpen(bet);
  };

  return (
    <div
      className={cn(BET_COLUMNS, BET_ROW, "group cursor-pointer text-[14px] tabular-nums", active ? "bg-soft" : "hover:bg-surface2/60")}
      // Shift+clique selecionaria o texto entre os dois cliques.
      onMouseDown={(e) => { if (e.shiftKey) e.preventDefault(); }}
      onClick={(e) => activate(e.shiftKey)}
    >
      <span
        className={cn("flex transition-opacity focus-within:opacity-100", selection.selectionMode ? "opacity-100" : "opacity-0 group-hover:opacity-100")}
        onClick={(e) => e.stopPropagation()}
      >
        <SelectCheckButton checked={selected} onClick={(e) => select(e.shiftKey)} label={`Selecionar ${market}`} />
      </span>
      <button
        type="button"
        title={market}
        onClick={(e) => { e.stopPropagation(); activate(e.shiftKey); }}
        className="min-w-0 truncate text-left text-[14px] font-medium"
      >
        {market}
      </button>
      <span className="truncate text-ink2">{bet.houseName ? houseDisplayName(bet.houseName) : ""}</span>
      <span className="text-right text-ink2">{oddLabel(bet.odd)}</span>
      <span className="truncate text-right text-ink2">{formatMoney(Number(bet.stake), { cents: "auto" })}</span>
      <span className={cn("truncate text-right", result.className)} title={statusLabel[mapResultToStatus(bet)]}>{result.text}</span>
    </div>
  );
}

function GameBlock({ bets, ...list }: ListProps & { bets: BetItem[] }) {
  const title = gameTitle(bets[0]);
  return (
    <div role="group" aria-label={title} className={BET_GAME}>
      <div className={cn(BET_COLUMNS, "h-7 text-[13px]")}>
        <span className="text-[12px] tabular-nums text-ink3">{formatTime(betDate(bets[0]))}</span>
        <p className="col-span-5 truncate text-ink2">{title}</p>
      </div>
      {bets.map((b) => <BetRow key={b.id} bet={b} {...list} />)}
    </div>
  );
}

export function BetDay({ day, ...list }: ListProps & { day: DayGroup }) {
  const { selection } = list;
  const ids = day.bets.map((b) => b.id);
  const state = groupCheckState(ids, selection.selected);
  const title = dayTitle(day.key);
  return (
    <div className={cn(BET_TABLE, "border-t border-line first:border-t-0")}>
      <div className="group flex h-[52px] items-center gap-3 border-b border-line px-6">
        <span className={cn("-mr-0.5 transition-opacity focus-within:opacity-100", selection.selectionMode ? "flex" : "hidden group-hover:flex group-focus-within:flex")}>
          <SelectCheckButton
            checked={state === true}
            indeterminate={state === "indeterminate"}
            onClick={() => selection.toggleMany(ids)}
            label={`Selecionar todas as apostas de ${title}`}
          />
        </span>
        <span className="text-[14px] font-semibold">{title}</span>
        <span className="text-[12px] tabular-nums text-ink3">{day.bets.length} {day.bets.length === 1 ? "aposta" : "apostas"}</span>
        <AnimatedSignedCurrency value={day.total} className="ml-auto text-[13px] font-semibold" />
      </div>
      {groupSameGame(day.bets).flatMap((game) => {
        // Múltipla tem vários jogos: bloco só dela, nunca junto das simples.
        const multis = game.filter((b) => betLegs(b));
        const singles = game.filter((b) => !betLegs(b));
        return [
          ...multis.map((b) => <GameBlock key={b.id} bets={[b]} {...list} />),
          ...(singles.length ? [<GameBlock key={singles[0].id} bets={singles} {...list} />] : []),
        ];
      })}
    </div>
  );
}
