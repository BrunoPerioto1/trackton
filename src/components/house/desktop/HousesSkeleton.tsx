import { Skeleton } from "@/components/ui/skeleton";
import { DK_CARD } from "@/components/desktop/styles";
import { cn } from "@/lib/utils";

// As colunas seguem a largura do card, não a da tela: o painel ao lado e o menu
// recolhido mudam o espaço. Com folga entram "Em aberto" e "ROI"; com mais, "Apostas".
export const HOUSE_TABLE = "[container-type:inline-size]";
export const HOUSE_COLUMNS = cn(
  "grid grid-cols-[30px_minmax(0,1fr)_110px_120px_120px] items-center gap-x-3 px-6",
  "[@container_(min-width:680px)]:grid-cols-[30px_minmax(0,1.6fr)_84px_minmax(0,1fr)_minmax(0,0.9fr)_minmax(0,1.2fr)_minmax(0,1.2fr)]",
  "[@container_(min-width:900px)]:grid-cols-[30px_minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,0.7fr)_minmax(0,1fr)_minmax(0,0.7fr)_minmax(0,1.2fr)_minmax(0,1.2fr)]",
);
export const HOUSE_COL_MID = "hidden [@container_(min-width:680px)]:block";
export const HOUSE_COL_WIDE = "hidden [@container_(min-width:900px)]:block";
export const HOUSE_KPIS = cn(DK_CARD, "grid grid-cols-2 overflow-hidden xl:grid-cols-[336px_repeat(3,minmax(0,1fr))]");
export const HOUSE_KPI = "flex min-h-[112px] flex-col justify-center gap-1.5 border-line px-6 py-3 text-left [&:not(:first-child)]:border-l max-xl:[&:nth-child(3)]:border-l-0 max-xl:[&:nth-child(n+3)]:border-t";

export function HouseKpisSkeleton() {
  return (
    <div className={HOUSE_KPIS} role="status" aria-label="Carregando casas">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className={HOUSE_KPI}>
          <Skeleton className="h-3 w-20" delay={i * 60} />
          <Skeleton className={cn("h-7", i === 0 ? "w-44" : "w-28")} delay={i * 60} />
          <Skeleton className="h-2.5 w-24" delay={i * 60} />
        </div>
      ))}
    </div>
  );
}

export function HouseListSkeleton() {
  return (
    <div aria-hidden="true">
      {Array.from({ length: 7 }, (_, i) => (
        <div key={i} className={cn(HOUSE_COLUMNS, "h-[58px] border-t border-line first:border-t-0")}>
          <Skeleton className="size-[30px] rounded-md" delay={i * 50} />
          <Skeleton className="h-3" style={{ width: `${30 + (i % 4) * 8}%` }} delay={i * 50} />
          <Skeleton className="h-2.5 w-12" delay={i * 50} />
          <Skeleton className={cn(HOUSE_COL_WIDE, "h-2.5 w-8 justify-self-center")} delay={i * 50} />
          <Skeleton className={cn(HOUSE_COL_MID, "h-2.5 w-16 justify-self-center")} delay={i * 50} />
          <Skeleton className={cn(HOUSE_COL_MID, "h-2.5 w-10 justify-self-center")} delay={i * 50} />
          <Skeleton className="h-3 w-20 justify-self-center" delay={i * 50} />
          <Skeleton className="h-3.5 w-24 justify-self-end" delay={i * 50} />
        </div>
      ))}
    </div>
  );
}

export function HousePanelSkeleton() {
  return (
    <div className="p-6" aria-hidden="true">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-5 h-7 w-40" delay={60} />
      <Skeleton className="mt-3 h-3 w-52" delay={90} />
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Skeleton className="h-[34px] rounded-md" delay={120} />
        <Skeleton className="h-[34px] rounded-md" delay={120} />
      </div>
      <Skeleton className="mt-6 h-3 w-28" delay={150} />
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="flex h-[52px] items-center justify-between border-b border-line last:border-b-0">
          <span className="space-y-2">
            <Skeleton className="h-3 w-20" delay={180 + i * 40} />
            <Skeleton className="h-2.5 w-24" delay={180 + i * 40} />
          </span>
          <Skeleton className="h-3 w-16" delay={180 + i * 40} />
        </div>
      ))}
    </div>
  );
}

export function HousesDesktopSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <HouseKpisSkeleton />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className={cn(DK_CARD, HOUSE_TABLE)}>
          <div className="flex h-[50px] items-center gap-6 border-b border-line px-6">
            {[60, 84, 76, 80].map((w, i) => <Skeleton key={i} className="h-3" style={{ width: w }} delay={i * 50} />)}
          </div>
          <div className="h-[34px] border-b border-line" />
          <HouseListSkeleton />
        </div>
        <div className={cn(DK_CARD, "hidden xl:block")}>
          <HousePanelSkeleton />
        </div>
      </div>
    </div>
  );
}
