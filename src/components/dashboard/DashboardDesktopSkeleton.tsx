import { Skeleton } from "@/components/ui/skeleton";
import { DK_CARD } from "@/components/desktop/styles";
import { cn } from "@/lib/utils";
import { DayRowsSkeleton } from "./desktop/DayCard";

/** Mesma geometria do dashboard desktop: nada se move quando os dados chegam. */
export function DashboardDesktopSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Carregando dashboard">
      <div className={cn(DK_CARD, "grid h-28 grid-cols-[minmax(0,1.68fr)_repeat(3,minmax(0,1fr))] divide-x divide-line")}>
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex flex-col justify-center px-[23px]">
            <Skeleton className="h-3 w-20" delay={i * 60} />
            <Skeleton className={cn("mt-3.5 h-6", i === 0 ? "w-48 max-w-full" : "w-24 max-w-full")} delay={i * 60 + 30} />
            <Skeleton className="mt-3 h-2.5 w-28 max-w-full" delay={i * 60 + 60} />
          </div>
        ))}
      </div>

      {/* 24 + cabeçalho (30 + 16) + gráfico (330) + 16. */}
      <div className={cn(DK_CARD, "p-6 pb-4")}>
        <div className="mb-4 flex h-[30px] items-center justify-between">
          <Skeleton className="h-4 w-36" delay={120} />
          <Skeleton className="h-[30px] w-52 rounded-md" delay={150} />
        </div>
        <Skeleton className="h-[330px] rounded-md" delay={200} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.34fr)_minmax(0,1fr)]">
        <div className={cn(DK_CARD, "p-6 pt-5")}>
          <div className="mb-3 flex h-7 items-center">
            <Skeleton className="h-4 w-32" delay={240} />
          </div>
          <div className="grid grid-cols-7 gap-[5px]">
            {Array.from({ length: 7 }, (_, i) => (
              <Skeleton key={`w${i}`} className="mb-1 h-3 w-6" delay={260} />
            ))}
            {Array.from({ length: 35 }, (_, i) => (
              <Skeleton key={i} className="h-[50px] rounded-md" delay={280 + (i % 7) * 20} />
            ))}
          </div>
        </div>
        <div className={cn(DK_CARD, "p-6 pt-5")}>
          <div className="mb-2 flex h-7 items-center justify-between">
            <Skeleton className="h-4 w-32" delay={260} />
            <Skeleton className="h-4 w-20" delay={260} />
          </div>
          <DayRowsSkeleton />
        </div>
      </div>
    </div>
  );
}
