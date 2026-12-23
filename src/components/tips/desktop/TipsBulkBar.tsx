import { ArrowCounterClockwise, Check, X } from "@phosphor-icons/react";
import { DK_PRIMARY } from "@/components/desktop/styles";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

const GHOST = "inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-[13px] font-medium hover:bg-foreground/[0.07]";

export function TipsBulkBar({
  count,
  stakeTotal,
  variant,
  onPlanilhar,
  onDismiss,
  onUndismiss,
  onClear,
}: {
  count: number;
  stakeTotal: number;
  variant: "pending" | "caiu";
  onPlanilhar: () => void;
  onDismiss: () => void;
  onUndismiss: () => void;
  onClear: () => void;
}) {
  if (count === 0) return null;
  return (
    <div className="sticky bottom-4 z-10 flex justify-center px-5 pb-1 pt-3">
      <div role="toolbar" aria-label="Ações das tips selecionadas" className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface2 p-2 pl-4 shadow-lg">
        <span aria-live="polite" className="mr-3 text-[13px] tabular-nums">
          <strong className="font-semibold">{count} selecionada{count === 1 ? "" : "s"}</strong>
          {variant === "pending" && stakeTotal > 0 && <span className="ml-2 text-ink2">{formatMoney(stakeTotal, { cents: "auto" })}</span>}
        </span>
        {variant === "pending" ? (
          <>
            <button type="button" onClick={onPlanilhar} className={cn(DK_PRIMARY, "h-9 px-4")}>
              <Check size={14} weight="bold" /> Planilhar {count}
            </button>
            <button type="button" onClick={onDismiss} className={GHOST}>
              <X size={14} /> {count === 1 ? "Caiu" : "Caíram"}
            </button>
          </>
        ) : (
          <button type="button" onClick={onUndismiss} className={GHOST}>
            <ArrowCounterClockwise size={14} /> Devolver para a fila
          </button>
        )}
        <button type="button" onClick={onClear} className={cn(GHOST, "text-ink2")}>Limpar</button>
      </div>
    </div>
  );
}
