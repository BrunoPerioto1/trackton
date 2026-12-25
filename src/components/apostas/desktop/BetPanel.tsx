import { useState } from "react";
import { format } from "date-fns";
import { ArrowsLeftRight, Copy, DotsThree, PencilSimple, Trash } from "@phosphor-icons/react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DK_SECONDARY } from "@/components/desktop/styles";
import { type BetItem, ResultIdEnum } from "@/api/routes/get-bets";
import { shortLegs } from "@/lib/bet-legs";
import { entryLabel } from "@/lib/bet-origin";
import { mapResultToStatus, previewProfit, type Status } from "@/lib/bet-status";
import { formatMoney, houseDisplayName } from "@/lib/format";
import { cn } from "@/lib/utils";
import { BetLegList } from "../BetLegs";
import { ResultDialog } from "./ResultDialog";
import { gameTitle, marketLine, oddLabel, whenLabel } from "./bet-display";

const RESULT_BOX: Record<Status, { word: string; box: string; text: string }> = {
  pendente: { word: "Aberta", box: "bg-surface2", text: "text-ink2" },
  ganha: { word: "Ganhou", box: "bg-success/10", text: "text-success" },
  meiaGanha: { word: "Meio ganha", box: "bg-success/10", text: "text-success" },
  perdida: { word: "Perdeu", box: "bg-danger/10", text: "text-danger" },
  meiaPerdida: { word: "Meio perdida", box: "bg-danger/10", text: "text-danger" },
  cancelada: { word: "Devolvida", box: "bg-surface2", text: "text-ink2" },
  cashout: { word: "Cashout", box: "bg-warn-soft", text: "text-warning" },
};

function Line({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <dt className="shrink-0 text-ink3">{label}</dt>
      <dd className={cn("min-w-0 truncate text-right font-medium tabular-nums", className)}>{children}</dd>
    </div>
  );
}

export interface BetPanelActions {
  onEdit: (bet: BetItem) => void;
  onDuplicate: (bet: BetItem) => void;
  onDelete: (id: number) => void;
  onFinalize: (id: number, resultId: ResultIdEnum, cashoutValue?: number) => void;
}

/** Detalhe da aposta aberta. */
export function BetPanel({ bet, onEdit, onDuplicate, onDelete, onFinalize }: BetPanelActions & { bet: BetItem }) {
  const [resultOpen, setResultOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const status = mapResultToStatus(bet);
  const stake = Number(bet.stake);
  const odd = Number(bet.odd);
  const profit = bet.profit != null ? Number(bet.profit) : null;
  const pending = status === "pendente";
  const box = RESULT_BOX[status];
  const legs = shortLegs(bet);
  const entry = entryLabel(bet);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 truncate text-[12px] tabular-nums text-ink3">{gameTitle(bet)} · {whenLabel(bet)}</p>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" aria-label="Mais ações da aposta" className="-my-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink3 hover:bg-surface2 hover:text-foreground">
              <DotsThree size={18} weight="bold" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" onCloseAutoFocus={(e) => e.preventDefault()}>
            <DropdownMenuItem onClick={() => onDuplicate(bet)} className="gap-2"><Copy size={14} /> Duplicar</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setDeleteOpen(true)} className="gap-2 text-danger"><Trash size={14} /> Excluir</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {legs ? (
        <BetLegList legs={legs} className="mt-4 text-[14px] leading-snug" />
      ) : (
        <h2 className="mt-4 text-[18px] font-semibold leading-snug">{marketLine(bet)}</h2>
      )}

      <div className={cn("mt-4 flex h-[52px] items-center justify-between gap-3 rounded-md px-4", box.box)}>
        <span className={cn("text-[13px] font-semibold", box.text)}>{box.word}</span>
        {!pending && (
          <span className={cn("text-[20px] font-semibold tabular-nums", box.text)}>
            {profit != null ? formatMoney(profit, { signed: true }) : "—"}
          </span>
        )}
      </div>

      <dl className="mt-4 divide-y divide-line text-[13px]">
        <Line label="Casa">{bet.houseName ? houseDisplayName(bet.houseName) : "—"}</Line>
        <Line label="Odd">{oddLabel(odd)}</Line>
        <Line label="Valor">{formatMoney(stake)}</Line>
        {pending ? (
          <Line label="Se ganhar, volta">{formatMoney(stake * odd)}</Line>
        ) : (
          <Line label="Voltou">{profit != null ? formatMoney(stake + profit) : "—"}</Line>
        )}
        {bet.sport && <Line label="Esporte">{bet.sport}</Line>}
        {/* Na múltipla o placar guardado é só o do primeiro jogo. */}
        {!legs && bet.homeScore != null && bet.awayScore != null && <Line label="Placar">{bet.homeScore} × {bet.awayScore}</Line>}
        {!legs && bet.corners != null && <Line label="Escanteios">{bet.corners}</Line>}
        {entry && <Line label="Entrou por">{entry}</Line>}
        {/* Só com o jogo identificado: aí a hora do topo é a do jogo. */}
        {bet.eventStartAt && <Line label="Planilhada em">{format(new Date(bet.betTime), "dd/MM HH:mm")}</Line>}
      </dl>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => onEdit(bet)} className={DK_SECONDARY}>
          <PencilSimple size={14} /> Editar
        </button>
        <button type="button" onClick={() => setResultOpen(true)} className={cn(DK_SECONDARY, "px-2")}>
          <ArrowsLeftRight size={14} /> Mudar resultado
        </button>
      </div>

      {resultOpen && <ResultDialog key={bet.id} aposta={bet} onClose={() => setResultOpen(false)} onFinalize={onFinalize} />}
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Excluir a aposta?"
        description="Ela some da lista e do histórico, e o lucro do período é recalculado sem ela. Não dá para desfazer."
        confirmLabel="Excluir"
        destructive
        onConfirm={() => {
          setDeleteOpen(false);
          onDelete(bet.id);
        }}
      />
    </div>
  );
}

/** Resumo das marcadas, no lugar do detalhe. */
export function SelectionPanel({ bets }: { bets: BetItem[] }) {
  const stake = bets.reduce((sum, b) => sum + Number(b.stake), 0);
  const win = bets.reduce((sum, b) => sum + previewProfit(ResultIdEnum.WON, Number(b.stake), Number(b.odd)), 0);
  const games = new Set(bets.map((b) => b.game));
  return (
    <div className="p-6">
      <h2 className="text-[18px] font-semibold">{bets.length} {bets.length === 1 ? "selecionada" : "selecionadas"}</h2>
      <p className="mt-1 truncate text-[13px] text-ink3">{games.size === 1 ? bets[0]?.game : `${games.size} jogos`}</p>
      <dl className="mt-4 divide-y divide-line text-[13px]">
        <Line label="Apostado">{formatMoney(stake)}</Line>
        <Line label="Se ganharem" className="text-success">{formatMoney(win, { signed: true })}</Line>
        <Line label="Se perderem" className="text-danger">{formatMoney(-stake, { signed: true })}</Line>
      </dl>
      <ul className="mt-4 max-h-[40vh] divide-y divide-line overflow-y-auto border-y border-line">
        {bets.map((b) => (
          <li key={b.id} className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium">{marketLine(b)}</p>
              <p className="truncate text-[12px] tabular-nums text-ink3">
                {b.houseName ? `${houseDisplayName(b.houseName)} · ` : ""}odd {oddLabel(b.odd)}
              </p>
            </div>
            <span className="shrink-0 text-[12px] tabular-nums text-ink2">{formatMoney(Number(b.stake), { cents: "auto" })}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
