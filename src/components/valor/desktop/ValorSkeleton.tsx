import { Skeleton } from "@/components/ui/skeleton";
import { DK_CARD } from "@/components/desktop/styles";
import { cn } from "@/lib/utils";

export const VALOR_GRID = "grid gap-6 lg:grid-cols-2 xl:grid-cols-[minmax(0,460px)_minmax(0,1fr)] lg:min-h-[calc(100dvh-120px)]";

/** Enquanto a justa é consultada: a mesma geometria do resultado. */
export function ValorResultSkeleton() {
  return (
    <div role="status" aria-label="Buscando a odd justa">
      <Skeleton className="h-[93px] w-full rounded-xl" />
      <div className="mt-6">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex h-[42px] items-center justify-between border-b border-line">
            <Skeleton className="h-3 w-24" delay={i * 60} />
            <Skeleton className="h-3 w-12" delay={i * 60} />
          </div>
        ))}
      </div>
      <Skeleton className="mt-7 h-3 w-64" delay={260} />
      <Skeleton className="mt-3 h-3 w-48" delay={300} />
    </div>
  );
}

export function ValorDesktopSkeleton() {
  return (
    <div className={VALOR_GRID}>
      <div className={cn(DK_CARD, "p-6")} role="status" aria-label="Carregando">
        <Skeleton className="h-[164px] w-full rounded-xl" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="mt-4">
            <Skeleton className="h-3 w-16" delay={i * 60} />
            <Skeleton className="mt-2 h-10 w-full rounded-md" delay={i * 60} />
          </div>
        ))}
        <Skeleton className="mt-4 h-10 w-full rounded-md" delay={200} />
      </div>
      <div className={cn(DK_CARD, "hidden lg:block")} />
    </div>
  );
}
