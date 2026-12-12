import { useRef } from "react";
import { HouseBalanceDto } from "@/api/routes/get-houses";
import { useLongPress } from "@/hooks/apostas/use-long-press";
import { formatInt, formatMoney, houseDisplayName } from "@/lib/format";
import { HouseAvatar } from "@/components/ui/house-avatar";
import { houseMoney } from "@/lib/house-groups";
import { stagger } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { usePerformanceColor } from "@/hooks/use-performance-color";

interface HouseRowMobileProps {
  house: HouseBalanceDto;
  onTap: () => void;
  onLongPress: () => void;
  /** Posicao na lista — define o degrau da cascata de entrada. */
  index?: number;
  /** Parada: apagada, com o lucro que deixou embaixo do nome. */
  stopped?: boolean;
}

/**
 * Casa na lista: um número só, o saldo. Embaixo do nome, as abertas — ou o
 * que falta conferir, em vermelho; na parada, o lucro que ela deixou.
 */
export function HouseRowMobile({ house, onTap, onLongPress, index = 0, stopped = false }: HouseRowMobileProps) {
  const color = usePerformanceColor();
  const real = Number(house.realHouseBalance);
  const money = houseMoney(house);
  const pending = Number(house.pendingBets);
  const profit = Number(house.totalBetProfit);
  // O navegador ainda emite o click ao soltar o dedo depois do toque longo.
  const suppressNextClick = useRef(false);
  const longPress = useLongPress(() => {
    suppressNextClick.current = true;
    onLongPress();
  });

  const subtitle =
    real < 0 ? (
      <span className="text-danger">{formatMoney(real)} a conferir</span>
    ) : stopped ? (
      <span style={{ color: color(profit) }}>lucro {formatMoney(profit, { signed: true })}</span>
    ) : pending > 0 ? (
      `${formatInt(pending)} ${pending === 1 ? "aberta" : "abertas"}`
    ) : (
      "nenhuma aberta"
    );

  return (
    <button
      type="button"
      onClick={() => {
        if (suppressNextClick.current) {
          suppressNextClick.current = false;
          return;
        }
        onTap();
      }}
      {...longPress}
      className="press animate-rise stagger flex min-h-[76px] w-full items-center gap-3.5 px-5 py-3 text-left"
      style={stagger(index)}
    >
      <HouseAvatar name={house.houseName} size="lg" className={cn("h-12 w-12 rounded-xl", stopped && "opacity-60")} />
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate text-[17px] font-medium", stopped && "text-zinc-400")}>{houseDisplayName(house.houseName)}</span>
        <span className={cn("block truncate text-[15px]", stopped ? "" : "text-zinc-500")}>{subtitle}</span>
      </span>
      <span className={cn("shrink-0 text-[17px] font-semibold tabular-nums", money.available > 0 && !stopped ? "text-foreground" : "text-zinc-500")}>
        {formatMoney(money.available)}
      </span>
    </button>
  );
}
