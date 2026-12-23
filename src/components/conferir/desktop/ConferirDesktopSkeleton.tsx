import { Skeleton } from "@/components/ui/skeleton";
import { DK_CARD } from "@/components/desktop/styles";
import { cn } from "@/lib/utils";
import { CONFERIR_ROW } from "./ConferirList";

export const CONFERIR_GRID = "grid gap-6 lg:h-[calc(100dvh-120px)] lg:min-h-[520px] lg:grid-cols-2 xl:grid-cols-[440px_minmax(0,1fr)]";

export function ConferirListSkeleton() {
  return (
    <div role="status" aria-label="Carregando conferência">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className={cn(CONFERIR_ROW, "border-t border-line first:border-t-0")}>
          <span />
          <span className="space-y-2">
            <Skeleton className="h-3" style={{ width: `${50 + (i % 3) * 14}%` }} delay={i * 60} />
            <Skeleton className="h-2.5 w-2/5" delay={i * 60} />
          </span>
          <span className="space-y-2">
            <Skeleton className="ml-auto h-3 w-16" delay={i * 60} />
            <Skeleton className="ml-auto h-2.5 w-10" delay={i * 60} />
          </span>
        </div>
      ))}
    </div>
  );
}

export function ConferirDetailSkeleton() {
  return (
    <div className="px-6 pt-6 xl:px-9" aria-hidden="true">
      <Skeleton className="h-3 w-28" />
      <Skeleton className="mt-9 h-6 w-64" delay={60} />
      <Skeleton className="mt-3 h-3 w-52" delay={90} />
      <Skeleton className="mt-7 h-[86px] w-full rounded-xl" delay={120} />
      <Skeleton className="mt-9 h-3.5 w-20" delay={150} />
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex justify-between border-b border-line py-4 last:border-b-0">
          <Skeleton className="h-3 w-28" delay={180 + i * 40} />
          <Skeleton className="h-3 w-36" delay={180 + i * 40} />
        </div>
      ))}
    </div>
  );
}

export function ConferirDesktopSkeleton() {
  return (
    <div className={CONFERIR_GRID}>
      <div className={cn(DK_CARD, "flex min-h-0 flex-col overflow-hidden")}>
        <div className="flex h-[50px] shrink-0 items-center gap-6 border-b border-line px-6">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-16" />
        </div>
        <div className="flex h-[46px] shrink-0 items-center gap-3 border-b border-line px-6">
          {[64, 76, 84].map((w, i) => <Skeleton key={i} className="h-6 rounded-md" style={{ width: w }} delay={i * 50} />)}
        </div>
        <ConferirListSkeleton />
      </div>
      <div className={cn(DK_CARD, "hidden overflow-hidden lg:block")}>
        <ConferirDetailSkeleton />
      </div>
    </div>
  );
}
