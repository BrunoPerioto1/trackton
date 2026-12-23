import { Skeleton } from "@/components/ui/skeleton";
import { DK_CARD } from "@/components/desktop/styles";
import { cn } from "@/lib/utils";
import { BET_COLUMNS, BET_GAME, BET_ROW, BET_TABLE } from "./BetList";

const GAMES = [2, 1, 3, 1, 3];

/** Cabeçalho do dia, blocos de jogo e linhas, na mesma grade da lista. */
export function BetListSkeleton() {
  return (
    <div aria-label="Carregando apostas" role="status" className={BET_TABLE}>
      <div className="flex h-[52px] items-center gap-3 border-b border-line px-6">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-3 w-16" delay={60} />
        <Skeleton className="ml-auto h-3.5 w-20" delay={120} />
      </div>
      {GAMES.map((rows, i) => (
        <div key={i} className={BET_GAME}>
          <div className={cn(BET_COLUMNS, "h-7")}>
            <Skeleton className="h-2.5 w-8" delay={i * 90} />
            <Skeleton className="h-2.5 w-28" delay={i * 90} />
          </div>
          {Array.from({ length: rows }, (_, row) => (
            <div key={row} className={cn(BET_COLUMNS, BET_ROW)}>
              <span />
              <Skeleton className="h-3" style={{ width: `${48 + ((i * 3 + row * 5) % 7) * 6}%` }} delay={i * 90 + row * 40} />
              <Skeleton className="h-2.5 w-14" delay={i * 90} />
              <Skeleton className="h-2.5 w-8 justify-self-end" delay={i * 90} />
              <Skeleton className="h-2.5 w-12 justify-self-end" delay={i * 90} />
              <Skeleton className="h-3 w-16 justify-self-end" delay={i * 90 + row * 40} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function BetPanelSkeleton() {
  return (
    <div className="p-6" aria-hidden="true">
      <Skeleton className="h-3 w-40" />
      <Skeleton className="mt-5 h-5 w-52" delay={60} />
      <Skeleton className="mt-4 h-[52px] w-full rounded-md" delay={120} />
      <div className="mt-4 divide-y divide-line">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex h-10 items-center justify-between">
            <Skeleton className="h-2.5 w-12" delay={i * 60} />
            <Skeleton className="h-3 w-20" delay={i * 60} />
          </div>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Skeleton className="h-[34px] rounded-md" />
        <Skeleton className="h-[34px] rounded-md" />
      </div>
    </div>
  );
}

/** Tela inteira (usada enquanto a rota carrega). */
export function ApostasDesktopSkeleton() {
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className={DK_CARD}>
        <div className="flex h-[50px] items-center gap-6 border-b border-line px-6">
          {[52, 66, 60, 70].map((w, i) => <Skeleton key={i} className="h-3" style={{ width: w }} delay={i * 60} />)}
        </div>
        <BetListSkeleton />
      </div>
      <div className={cn(DK_CARD, "hidden xl:block")}>
        <BetPanelSkeleton />
      </div>
    </div>
  );
}
