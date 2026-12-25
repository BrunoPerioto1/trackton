import { useState } from "react";
import { format } from "date-fns";
import { Checks, PencilSimple, Trash } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { SheetButton } from "@/components/ui/sheet-parts";
import { cn } from "@/lib/utils";
import { formatMoney, formatTime, formatOdd, houseDisplayName, signColor } from "@/lib/format";
import { colorByResultId, mapResultToStatus } from "@/lib/bet-status";
import { betDate } from "@/lib/bet-grouping";
import { type BetItem, ResultIdEnum } from "@/api/routes/get-bets";
import { shortLegs, singleGameMarket } from "@/lib/bet-legs";
import { BetLegList } from "./BetLegs";
import { BottomSheet } from "./BottomSheet";
import { LiquidarSheet } from "./LiquidarSheet";

export function ApostaDetailSheet({
  aposta,
  onClose,
  onEdit,
  onDelete,
  onFinalize,
}: {
  aposta: BetItem | null;
  onClose: () => void;
  onEdit?: (a: BetItem) => void;
  onDelete?: (id: number) => void;
  onDuplicate?: (a: BetItem) => void;
  onFinalize?: (id: number, resultId: ResultIdEnum, cashoutValue?: number) => void;
}) {
  const [liquidarOpen, setLiquidarOpen] = useState(false);

  if (!aposta) return null;
  const status = mapResultToStatus(aposta);
  const stake = Number(aposta.stake);
  const odd = Number(aposta.odd);
  const profit = aposta.profit != null ? Number(aposta.profit) : null;
  const pending = status === "pendente";
  const house = aposta.houseName ? houseDisplayName(aposta.houseName) : null;
  const when = betDate(aposta);
  const retorno = pending ? stake * odd : profit != null ? stake + profit : null;
  const legs = shortLegs(aposta);
  const selection = legs ? (
    <BetLegList legs={legs} className="text-base leading-snug" />
  ) : (
    <p className="text-[17px] font-medium leading-snug">{singleGameMarket(aposta.market, aposta.sport)}</p>
  );
  const resultColor = colorByResultId[String(aposta.resultId)];
  const resultWord: Record<string, string> = {
    ganha: "Ganhou",
    perdida: "Perdeu",
    meiaGanha: "Meia ganha",
    meiaPerdida: "Meia perdida",
    cashout: "Cashout",
    cancelada: "Cancelada",
  };

  return (
    <BottomSheet
      open={!!aposta}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      hideClose
      title={aposta.game}
      subtitle={[format(when, "dd/MM"), formatTime(when), house].filter(Boolean).join(" · ")}
    >
      <div className="space-y-4 pb-4">
        {pending ? (
          <div className="rounded-2xl border border-foreground/[0.1] bg-foreground/[0.03] px-5 py-4">
            {selection}
            <div className="mt-4 grid grid-cols-3 gap-3 border-t border-foreground/[0.08] pt-4">
              {[
                ["Odd", formatOdd(odd, { decimals: 2 })],
                ["Apostado", formatMoney(stake)],
                ["Retorno", retorno != null ? formatMoney(retorno) : "—"],
              ].map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">{label}</p>
                  <p className="mt-1 truncate text-xl font-semibold tabular-nums">{value}</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          // Uma caixa só: o mercado e o resultado juntos, na cor do resultado.
          <button
            type="button"
            onClick={onFinalize ? () => setLiquidarOpen(true) : undefined}
            aria-label={onFinalize ? "Mudar o resultado" : undefined}
            className="block w-full rounded-2xl border px-5 py-4 text-left"
            style={{ borderColor: `color-mix(in srgb, ${resultColor} 35%, transparent)`, background: `color-mix(in srgb, ${resultColor} 9%, transparent)` }}
          >
            {selection}
            <div className="mt-3 flex items-end justify-between gap-3">
              <span className="text-base font-medium" style={{ color: resultColor }}>{resultWord[status]}</span>
              <span className={cn("text-[30px] font-bold leading-none tabular-nums", profit == null ? "text-muted" : signColor(profit))}>
                {profit != null ? formatMoney(profit, { signed: true }) : "—"}
              </span>
            </div>
          </button>
        )}

        {!pending && (
          <p className="text-[15px] tabular-nums text-zinc-400">
            @{formatOdd(odd, { decimals: 2 })} · {formatMoney(stake)} apostados{retorno != null && ` · retorno ${formatMoney(retorno)}`}
          </p>
        )}
        {aposta.eventStartAt && (
          // Só com o jogo identificado: aí a data do título é a do jogo, e
          // esta é a de quando a aposta foi registrada.
          <p className="text-sm text-zinc-500">
            Planilhada em {format(new Date(aposta.betTime), "dd/MM")} às {formatTime(aposta.betTime)}
          </p>
        )}

        {pending && onFinalize && (
          <SheetButton onClick={() => setLiquidarOpen(true)}>
            <Checks weight="bold" /> Liquidar
          </SheetButton>
        )}
        <div className="flex items-center gap-3">
          {onEdit && (
            <Button
              variant="secondary"
              className="h-14 flex-1 rounded-2xl border-transparent bg-foreground/[0.06] text-base [&_svg]:size-5"
              onClick={() => {
                onEdit(aposta);
                onClose();
              }}
            >
              <PencilSimple /> Editar
            </Button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => {
                onDelete(aposta.id);
                onClose();
              }}
              className="press flex h-14 items-center gap-2 px-5 text-base font-medium text-danger"
            >
              <Trash size={20} /> Excluir
            </button>
          )}
        </div>
      </div>

      {onFinalize && (
        <LiquidarSheet
          open={liquidarOpen}
          onOpenChange={setLiquidarOpen}
          aposta={aposta}
          onFinalize={onFinalize}
          onDone={() => {
            setLiquidarOpen(false);
            onClose();
          }}
        />
      )}
    </BottomSheet>
  );
}
