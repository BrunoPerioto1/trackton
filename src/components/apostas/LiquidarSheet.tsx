import { useState } from "react";
import { cn } from "@/lib/utils";
import { formatMoney, formatOdd, signColor } from "@/lib/format";
import { RowGroup, SheetSection } from "@/components/ui/sheet-parts";
import { mapResultToStatus, previewProfit } from "@/lib/bet-status";
import { type BetItem, ResultIdEnum } from "@/api/routes/get-bets";
import { BottomSheet } from "./BottomSheet";
import { CashoutSheet } from "./CashoutSheet";

const rows: { resultId: ResultIdEnum; label: string; section: "Resultado" | "Parcial" }[] = [
  { resultId: ResultIdEnum.WON, label: "Ganha", section: "Resultado" },
  { resultId: ResultIdEnum.LOST, label: "Perdida", section: "Resultado" },
  { resultId: ResultIdEnum.HALF_WON, label: "Meia ganha", section: "Parcial" },
  { resultId: ResultIdEnum.HALF_LOST, label: "Meia perdida", section: "Parcial" },
];

export function LiquidarSheet({
  open,
  onOpenChange,
  aposta,
  onFinalize,
  onDone,
  suggestedResultId,
  nested = true,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  aposta: BetItem;
  onFinalize: (id: number, resultId: ResultIdEnum, cashoutValue?: number) => void;
  // Fecha o LiquidarSheet E o ApostaDetailSheet por trás — depois de liquidar
  // volta pra listagem, mesmo comportamento de antes.
  onDone: () => void;
  /** Quando o bot tem proposta, a opção dele vem marcada. Você ainda escolhe. */
  suggestedResultId?: ResultIdEnum;
  nested?: boolean;
}) {
  const [cashoutOpen, setCashoutOpen] = useState(false);
  const stake = Number(aposta.stake);
  const odd = Number(aposta.odd);
  const current = mapResultToStatus(aposta) === "pendente" ? undefined : (aposta.resultId as ResultIdEnum);

  const finalize = (resultId: ResultIdEnum) => {
    onFinalize(aposta.id, resultId);
    onDone();
  };

  const row = (key: string | number, label: string, right: React.ReactNode, onClick: () => void, highlight?: boolean, badge?: string) => (
    <button
      key={key}
      type="button"
      onClick={onClick}
      className={cn("press flex min-h-[60px] w-full items-center gap-3 px-5 text-left", highlight ? "bg-accent/[0.16]" : "hover:bg-foreground/[0.03]")}
    >
      <span className="flex-1 text-[17px] text-foreground">{label}</span>
      {badge && <span className="rounded-md bg-accent px-2 py-0.5 text-[13px] font-medium text-white">{badge}</span>}
      {right}
    </button>
  );
  const money = (value: number) => (
    <span className={cn("text-[17px] font-medium tabular-nums", signColor(value))}>{formatMoney(value, { signed: true })}</span>
  );

  // Cada grupo vira um bloco: dá pra ler em três olhadas.
  return (
    <BottomSheet
      nested={nested}
      open={open}
      onOpenChange={onOpenChange}
      title="Liquidar"
      subtitle={`${aposta.game} · ${formatMoney(stake)} @ ${formatOdd(odd, { decimals: 2 })}`}
    >
      <div className="space-y-5 pb-4">
        {(["Resultado", "Parcial"] as const).map((section) => (
          <SheetSection key={section} label={section}>
            <RowGroup>
              {rows
                .filter((r) => r.section === section)
                .map((r) =>
                  row(
                    r.resultId,
                    r.label,
                    money(previewProfit(r.resultId, stake, odd)),
                    () => finalize(r.resultId),
                    (suggestedResultId ?? current) === r.resultId,
                    suggestedResultId === r.resultId ? "proposta do bot" : current === r.resultId ? "atual" : undefined,
                  ),
                )}
            </RowGroup>
          </SheetSection>
        ))}

        <SheetSection label="Outros">
          <RowGroup>
            {row("cashout", "Cashout", <span className="text-[17px] text-zinc-400">informar valor</span>, () => setCashoutOpen(true), current === ResultIdEnum.CASHOUT)}
            {row(
              "cancel",
              "Cancelada",
              <span className="text-[17px] tabular-nums text-zinc-400">{formatMoney(0)}</span>,
              () => finalize(ResultIdEnum.CANCELED),
              current === ResultIdEnum.CANCELED,
            )}
            {current !== undefined &&
              row("pending", "Voltar a pendente", <span className="text-[17px] text-zinc-400">sem resultado</span>, () => finalize(ResultIdEnum.PENDING))}
          </RowGroup>
        </SheetSection>
      </div>

      <CashoutSheet
        open={cashoutOpen}
        onOpenChange={setCashoutOpen}
        onConfirm={(value) => {
          onFinalize(aposta.id, ResultIdEnum.CASHOUT, value);
          onDone();
        }}
      />
    </BottomSheet>
  );
}
