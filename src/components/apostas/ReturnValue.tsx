import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { formatMoney, signColor } from "@/lib/format";
import { mapResultToStatus } from "@/lib/bet-status";
import { useAnimatedNumber } from "@/hooks/use-animated-number";
import type { BetItem } from "@/api/routes/get-bets";

export function ReturnValue({
  aposta,
  className,
  pending,
}: {
  aposta: BetItem;
  className?: string;
  /** O que mostrar enquanto está aberta (padrão: "—"). O componente segue
   *  montado, então ao liquidar o lucro corre do zero até o valor. */
  pending?: ReactNode;
}) {
  const status = mapResultToStatus(aposta);
  const settled = status !== "pendente" && status !== "cancelada";
  // Pendente conta como 0: ao liquidar, o lucro corre do zero até o valor.
  const lucro = settled ? Number(aposta.profit ?? 0) : 0;
  const { display, animating } = useAnimatedNumber(lucro);

  if (status === "pendente" && pending !== undefined) return <>{pending}</>;
  if (status === "pendente") return <span className={cn("opacity-35 tabular-nums whitespace-nowrap", className)}>—</span>;
  if (status === "cancelada")
    return <span className={cn("opacity-55 tabular-nums whitespace-nowrap", className)}>{formatMoney(Number(aposta.stake ?? 0))}</span>;
  return (
    <span
      className={cn(
        "inline-block tabular-nums font-medium whitespace-nowrap",
        signColor(Math.round(lucro * 100)),
        animating && "animate-value-pop",
        className
      )}
    >
      {formatMoney(display, { signed: true })}
    </span>
  );
}
