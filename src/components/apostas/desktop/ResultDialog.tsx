import { useState } from "react";
import { Check } from "@phosphor-icons/react";
import { DeskModal, DeskModalBody, DeskModalFooter } from "@/components/desktop/modal";
import { DK_PRIMARY, DK_SECONDARY } from "@/components/desktop/styles";
import { CashoutDialog } from "../CashoutDialog";
import { type BetItem, ResultIdEnum } from "@/api/routes/get-bets";
import { previewProfit } from "@/lib/bet-status";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { marketLine } from "./bet-display";

const OPTIONS: { id: ResultIdEnum; label: string; dot: string }[] = [
  { id: ResultIdEnum.WON, label: "Ganha", dot: "bg-success" },
  { id: ResultIdEnum.LOST, label: "Perdida", dot: "bg-danger" },
  { id: ResultIdEnum.HALF_WON, label: "Meio ganha", dot: "bg-success" },
  { id: ResultIdEnum.HALF_LOST, label: "Meio perdida", dot: "bg-danger" },
  { id: ResultIdEnum.CANCELED, label: "Devolvida", dot: "bg-ink3" },
  { id: ResultIdEnum.CASHOUT, label: "Cashout", dot: "bg-warning" },
  { id: ResultIdEnum.PENDING, label: "Aberta", dot: "bg-accent" },
];

/** "Mudar resultado": escolhe e só grava no "Aplicar" (ou no "Confirmar" do cashout). */
export function ResultDialog({
  aposta,
  onClose,
  onFinalize,
}: {
  aposta: BetItem;
  onClose: () => void;
  onFinalize: (id: number, resultId: ResultIdEnum, cashoutValue?: number) => void;
}) {
  const current = aposta.resultId as ResultIdEnum;
  const [chosen, setChosen] = useState<ResultIdEnum>(current === ResultIdEnum.PENDING ? ResultIdEnum.WON : current);
  const [cashout, setCashout] = useState(false);
  const stake = Number(aposta.stake);
  const odd = Number(aposta.odd);

  const preview = (id: ResultIdEnum) => {
    if (id === ResultIdEnum.CASHOUT) return "informar valor";
    if (id === ResultIdEnum.PENDING) return "volta a pendente";
    return formatMoney(previewProfit(id, stake, odd), { signed: true });
  };

  const apply = () => {
    if (chosen === ResultIdEnum.CASHOUT) {
      setCashout(true);
      return;
    }
    onFinalize(aposta.id, chosen);
    onClose();
  };

  if (cashout) {
    return (
      <CashoutDialog
        open
        stake={stake}
        subtitle={aposta.game}
        onClose={onClose}
        onConfirm={(value) => onFinalize(aposta.id, ResultIdEnum.CASHOUT, value)}
      />
    );
  }

  return (
    <DeskModal open onClose={onClose} title="Mudar resultado" subtitle={marketLine(aposta)} className="max-w-[320px]">
      <DeskModalBody className="gap-0.5 px-2 py-3">
        <div role="radiogroup" aria-label="Resultado">
          {OPTIONS.map((o) => (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={chosen === o.id}
              // Aposta aberta não tem pra onde "voltar".
              disabled={o.id === ResultIdEnum.PENDING && current === ResultIdEnum.PENDING}
              onClick={() => setChosen(o.id)}
              className={cn(
                "flex h-[38px] w-full items-center gap-2.5 rounded-md px-3 text-left text-[13px] disabled:opacity-40",
                chosen === o.id ? "bg-soft" : "hover:bg-surface2",
              )}
            >
              <span className={cn("h-2 w-2 shrink-0 rounded-full", o.dot)} aria-hidden="true" />
              <span className="flex-1">{o.label}</span>
              <span className="text-[12px] tabular-nums text-ink3">{preview(o.id)}</span>
            </button>
          ))}
        </div>
      </DeskModalBody>
      <DeskModalFooter>
        <button type="button" onClick={onClose} className={DK_SECONDARY}>Cancelar</button>
        <button type="button" onClick={apply} disabled={chosen === current} className={DK_PRIMARY}>
          <Check size={14} weight="bold" /> Aplicar
        </button>
      </DeskModalFooter>
    </DeskModal>
  );
}
