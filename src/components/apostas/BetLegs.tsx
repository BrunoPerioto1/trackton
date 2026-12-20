import { cn } from "@/lib/utils";
import type { BetLegs as Legs } from "@/lib/bet-legs";

/** "Múltipla" e a contagem, no lugar do nome do jogo. */
export function MultiTitle({ count, className }: { count: number; className?: string }) {
  return (
    <p className={cn("flex items-baseline gap-1.5", className)}>
      Múltipla
      <span className="text-[0.85em] font-normal text-zinc-500">{count} jogos</span>
    </p>
  );
}

/**
 * Os jogos da múltipla, cada um com o palpite dele, na mesma margem do título.
 * `inline` põe jogo e palpite lado a lado, com os palpites alinhados numa
 * coluna; sem ele o palpite desce pra baixo do jogo.
 */
export function BetLegList({ legs, inline = false, className }: { legs: Legs; inline?: boolean; className?: string }) {
  const hasGames = legs.legs.some((leg) => leg.game);
  return (
    <ul
      className={cn(
        inline ? "grid gap-x-4 gap-y-0.5 text-xs" : "space-y-2.5",
        inline && (hasGames && !legs.shared ? "grid-cols-[fit-content(45%)_minmax(0,1fr)]" : "grid-cols-[minmax(0,1fr)]"),
        className,
      )}
    >
      {legs.legs.map((leg, i) => (
        <li key={i} className={inline ? "col-span-full grid grid-cols-subgrid" : undefined}>
          {leg.game && <span className="block min-w-0 text-foreground">{leg.game}</span>}
          {leg.market && <span className={cn("block min-w-0 text-zinc-400", inline && !leg.game && "col-span-full")}>{leg.market}</span>}
        </li>
      ))}
      {legs.shared && <li className={cn("text-zinc-400", inline && "col-span-full")}>{legs.shared}</li>}
    </ul>
  );
}
