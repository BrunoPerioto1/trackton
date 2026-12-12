import { ListCardSkeleton, Skeleton } from "@/components/ui/skeleton";

/** Mesma geometria do ApostasGroupedMobile: mês, dia e os blocos de jogo. */
export function ApostasMobileSkeleton() {
  return (
    <section className="space-y-4" aria-busy="true" aria-label="Carregando apostas">
      <div className="flex items-center justify-between px-1">
        <Skeleton className="h-7 w-36" />
        <Skeleton className="h-6 w-24" />
      </div>
      <ApostasDaySkeleton games={[2, 1]} />
      <ApostasDaySkeleton games={[1]} delay={180} />
    </section>
  );
}

/** Um dia: cabeçalho e os jogos (cada número é quantas apostas o jogo tem). */
export function ApostasDaySkeleton({ games = [2, 1], delay = 0 }: { games?: number[]; delay?: number }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <Skeleton className="h-4 w-24" delay={delay} />
        <Skeleton className="h-4 w-16" delay={delay} />
      </div>
      {games.map((rows, i) => (
        <ListCardSkeleton key={i} header rows={rows} delay={delay + i * 90} />
      ))}
    </div>
  );
}
