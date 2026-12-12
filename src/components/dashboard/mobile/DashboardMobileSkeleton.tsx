import { Skeleton } from "@/components/ui/skeleton";

/**
 * Esqueleto com a MESMA geometria do DashboardMobileView (título, lucro grande,
 * período, barras do dia a dia e o resumo 2×2). Os blocos já estão no lugar
 * quando os dados chegam: nada pula.
 */
export function DashboardMobileSkeleton() {
  return (
    <div className="px-5 pt-6 pb-8" aria-busy="true" aria-label="Carregando início">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <Skeleton className="h-9 w-28" />
          <Skeleton className="mt-2 h-4 w-48" delay={40} />
        </div>
        {/* Filtro e globo: só o ícone, como os botões reais. */}
        {[0, 1].map((i) => (
          <span key={i} className="flex h-11 w-11 items-center justify-center">
            <Skeleton className="h-6 w-6 rounded-md" />
          </span>
        ))}
      </div>

      <div className="mt-7">
        <Skeleton className="h-4 w-24" delay={60} />
        <Skeleton className="mt-2 h-11 w-52" delay={90} />
      </div>

      <div className="mt-7 flex gap-1">
        <Skeleton className="h-10 flex-1 rounded-full" delay={120} />
        <Skeleton className="h-10 flex-1 rounded-full" delay={150} />
      </div>

      <div className="mt-8">
        <div className="mb-4 flex items-center justify-between gap-3">
          <Skeleton className="h-5 w-24" delay={160} />
          <Skeleton className="h-3.5 w-36" delay={160} />
        </div>
        <div className="flex h-[170px] items-end gap-[3px]">
          {[38, 62, 20, 75, 48, 30, 88, 55, 26, 68, 42, 80].map((h, i) => (
            <Skeleton key={i} className="flex-1 rounded-[3px]" style={{ height: `${h}%` }} delay={180 + i * 20} />
          ))}
        </div>
        <Skeleton className="mt-2 h-3 w-full" delay={200} />
      </div>

      <div className="mt-9">
        <Skeleton className="mb-3 h-5 w-36" delay={220} />
        <div className="grid grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rounded-2xl bg-foreground/[0.045] px-4 py-4">
              <Skeleton className="h-4 w-12" delay={240 + i * 40} />
              <Skeleton className="mt-2 h-7 w-24" delay={260 + i * 40} />
              <Skeleton className="mt-2 h-3.5 w-20" delay={280 + i * 40} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
