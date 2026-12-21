import { Badge } from "@/components/ui/badge";
import { SelectCheckButton } from "@/components/ui/select-check";
import { cn } from "@/lib/utils";
import { formatMoney, formatTime, formatOdd, houseDisplayName } from "@/lib/format";
import { mapResultToStatus, statusLabel, statusVariant } from "@/lib/bet-status";
import { betDate } from "@/lib/bet-grouping";
import { betLegs } from "@/lib/bet-legs";
import { type BetItem, ResultIdEnum } from "@/api/routes/get-bets";
import type { BulkSelection } from "@/hooks/apostas/use-bulk-selection";
import { BetLegList, MultiTitle } from "./BetLegs";
import { ReturnValue } from "./ReturnValue";
import { RowActions } from "./RowActions";

// Uma única definição de colunas pro cabeçalho e pras linhas — antes cada
// célula tinha sua largura solta (w-12/w-20/w-24) e nada alinhava de fato.
export const BET_GRID =
  "grid items-center gap-3 grid-cols-[20px_46px_88px_minmax(0,1fr)_56px_84px_100px_104px_32px]";

// Ícone não tem linha de base: o espaço de largura zero dá a ele a do título da
// múltipla, e o ícone fica centrado nessa linha.
const ICON_LINE = "flex items-center text-sm";
const ZERO_WIDTH = "\u200b";

export function BetRowDesktop({
  aposta,
  onEdit,
  onDelete,
  onDuplicate,
  onFinalize,
  selection,
  orderedIds,
  inGame = false,
}: {
  aposta: BetItem;
  /** Dentro de um grupo de jogo: o nome do jogo e a hora ficam no cabeçalho do grupo. */
  inGame?: boolean;
  onEdit?: (a: BetItem) => void;
  onDelete?: (id: number) => void;
  onDuplicate?: (a: BetItem) => void;
  onFinalize?: (id: number, resultId: ResultIdEnum, cashoutValue?: number) => void;
  selection: BulkSelection;
  orderedIds: number[];
}) {
  const status = mapResultToStatus(aposta);
  const isSelected = selection.isSelected(aposta.id);
  const legs = betLegs(aposta);

  const handleSelect = (shiftKey: boolean) => {
    if (shiftKey) selection.selectRange(orderedIds, aposta.id);
    else if (!selection.selectionMode) selection.enter(aposta.id);
    else selection.toggle(aposta.id);
  };

  // Fora do modo de seleção, clique na linha não faz nada — só o shift, que
  // já começa a seleção pelo intervalo (igual à tela de Tips).
  const handleRowClick = (e: React.MouseEvent) => {
    if (!selection.selectionMode && !e.shiftKey) return;
    handleSelect(e.shiftKey);
  };

  // Shift+clique selecionaria o texto entre os dois cliques.
  const preventShiftTextSelection = (e: React.MouseEvent) => {
    if (e.shiftKey) e.preventDefault();
  };

  return (
    <div
      className={cn(
        BET_GRID,
        // Múltipla tem três linhas ou mais: hora, odd e valor ficam na do título.
        legs && "items-baseline",
        "group px-2 -mx-2 rounded-md transition-colors duration-150",
        "py-[7px]",
        selection.selectionMode && "cursor-pointer",
        // Hover é percebido, não anunciado; seleção é clara, não dominante. O
        // verde/vermelho do resultado segue sendo o mais forte da linha.
        isSelected
          ? "bg-accent/[0.1] hover:bg-accent/[0.14]"
          : "hover:bg-foreground/[0.025]"
      )}
      onClick={handleRowClick}
      onMouseDown={preventShiftTextSelection}
    >
      <span
        className={cn("transition-opacity", legs && ICON_LINE, selection.selectionMode || isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100")}
        onClick={(e) => e.stopPropagation()}
      >
        {legs && ZERO_WIDTH}
        {/* onClick traz o shiftKey (intervalo). Círculo no accent, como em
            Tips e Conferência: verde aqui competia com o resultado. */}
        <SelectCheckButton
          checked={isSelected}
          onClick={(e) => handleSelect(e.shiftKey)}
          label="Selecionar aposta"
        />
      </span>

      <span className="text-xs tabular-nums opacity-45">{inGame ? "" : formatTime(betDate(aposta))}</span>

      {/* No grupo do jogo a casa vai na linha de cima do mercado. */}
      {!inGame && <span className="text-xs opacity-55 truncate">{aposta.houseName ? houseDisplayName(aposta.houseName) : ""}</span>}

      {legs && inGame ? (
        // No bloco: "Múltipla" já está no cabeçalho; aqui a casa e os jogos.
        <div className="min-w-0 col-span-2">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted truncate">
            {aposta.houseName ? `${houseDisplayName(aposta.houseName)} · ` : ""}Múltipla
          </p>
          {/* Mesmo tamanho do mercado das simples. */}
          <BetLegList legs={legs} inline className="mt-1 text-sm gap-y-1" />
        </div>
      ) : legs ? (
        <div className="min-w-0">
          <MultiTitle count={legs.count} className="text-sm font-medium" />
          <BetLegList legs={legs} inline className="mt-1" />
        </div>
      ) : (
        <div className={cn("min-w-0", inGame && "col-span-2")}>
          {inGame ? (
            <>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted truncate">
                {aposta.houseName ? `${houseDisplayName(aposta.houseName)} · ` : ""}Aposta simples
              </p>
              <p className="text-sm truncate">{aposta.market}</p>
            </>
          ) : (
            <>
              <p className="font-medium text-sm truncate">{aposta.game}</p>
              <p className="text-xs opacity-55 truncate">{aposta.market}</p>
            </>
          )}
        </div>
      )}

      <span className="text-right text-sm tabular-nums opacity-80">{formatOdd(aposta.odd)}</span>
      <span className="text-right text-sm tabular-nums opacity-80">{formatMoney(Number(aposta.stake))}</span>
      <ReturnValue aposta={aposta} className="text-sm text-right" />

      <Badge variant={statusVariant[status]} className="justify-self-start">{statusLabel[status]}</Badge>

      <span onClick={(e) => e.stopPropagation()} className={cn("justify-self-end", legs && ICON_LINE)}>
        {legs && ZERO_WIDTH}
        <RowActions aposta={aposta} onEdit={onEdit} onDelete={onDelete} onDuplicate={onDuplicate} onFinalize={onFinalize} />
      </span>
    </div>
  );
}
