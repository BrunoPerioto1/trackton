import { useState } from "react";
import { Check } from "@phosphor-icons/react";
import { DeskModal, DeskModalBody, DeskModalFooter } from "@/components/desktop/modal";
import { DK_PRIMARY, DK_SECONDARY } from "@/components/desktop/styles";
import { formatMoney, signColor } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Valor que a casa devolveu. Só grava no "Confirmar". */
export function CashoutDialog({
  open,
  stake,
  subtitle,
  onClose,
  onConfirm,
}: {
  open: boolean;
  stake: number;
  subtitle?: string;
  onClose: () => void;
  onConfirm: (value: number) => void;
}) {
  const [value, setValue] = useState("");
  const received = value === "" ? NaN : Number(value);
  const valid = Number.isFinite(received);
  const profit = valid ? received - stake : null;

  return (
    <DeskModal open={open} onClose={onClose} title="Cashout" subtitle={subtitle} className="max-w-[300px]">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          onConfirm(received);
          setValue("");
          onClose();
        }}
      >
        <DeskModalBody>
          <label className="flex flex-col gap-1.5 text-[12px] text-ink2">
            Valor recebido
            <input
              type="number"
              step="0.01"
              autoFocus
              placeholder="0,00"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="h-10 rounded-lg border border-line bg-background px-3 text-[13px] tabular-nums text-foreground outline-none focus:border-accent"
            />
          </label>
          <dl className="divide-y divide-line text-[13px]">
            <div className="flex justify-between py-2.5">
              <dt className="text-ink3">Apostado</dt>
              <dd className="font-medium tabular-nums">{formatMoney(stake)}</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-ink3">Lucro</dt>
              <dd className={cn("font-medium tabular-nums", profit != null && signColor(profit))}>
                {profit != null ? formatMoney(profit, { signed: true }) : "—"}
              </dd>
            </div>
          </dl>
        </DeskModalBody>
        <DeskModalFooter>
          <button type="button" onClick={onClose} className={DK_SECONDARY}>Cancelar</button>
          <button type="submit" disabled={!valid} className={DK_PRIMARY}>
            <Check size={14} weight="bold" /> Confirmar
          </button>
        </DeskModalFooter>
      </form>
    </DeskModal>
  );
}
