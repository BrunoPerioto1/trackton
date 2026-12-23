import { Skeleton } from "@/components/ui/skeleton";
import { DK_CARD } from "@/components/desktop/styles";
import { cn } from "@/lib/utils";
import { TIP_COLUMNS } from "./TipList";

const BLOCKS = [2, 4, 3];

export function TipListSkeleton() {
  return (
    <div role="status" aria-label="Carregando tips">
      {BLOCKS.map((rows, i) => (
        <div key={i} className="border-t border-line first:border-t-0">
          <div className="flex h-11 items-center gap-2 border-b border-line px-6">
            <Skeleton className="h-3 w-28" delay={i * 90} />
          </div>
          {Array.from({ length: rows }, (_, row) => (
            <div key={row} className={cn(TIP_COLUMNS, "h-14 border-t border-line first-of-type:border-t-0")}>
              <span />
              <span className="space-y-2">
                <Skeleton className="h-3 w-10" delay={i * 90 + row * 40} />
                <Skeleton className="h-2.5 w-12" delay={i * 90 + row * 40} />
              </span>
              <span className="space-y-2">
                <Skeleton className="h-3" style={{ width: `${44 + ((i * 3 + row * 5) % 7) * 6}%` }} delay={i * 90 + row * 40} />
                <Skeleton className="h-2.5 w-24" delay={i * 90 + row * 40} />
              </span>
              <Skeleton className="h-2.5 w-14" delay={i * 90} />
              <Skeleton className="h-2.5 w-10 justify-self-end" delay={i * 90} />
              <Skeleton className="h-4 w-10 justify-self-end" delay={i * 90} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function TipPanelSkeleton() {
  return (
    <div className="p-6" aria-hidden="true">
      <Skeleton className="h-3 w-40" />
      <Skeleton className="mt-5 h-5 w-56" delay={60} />
      <div className="mt-5 grid grid-cols-2 gap-3">
        <Skeleton className="h-10 rounded-md" delay={90} />
        <Skeleton className="h-10 rounded-md" delay={90} />
      </div>
      <Skeleton className="mt-5 h-10 w-full rounded-md" delay={120} />
      <Skeleton className="mt-5 h-3 w-48" delay={150} />
      <Skeleton className="mt-4 h-10 w-full rounded-md" delay={180} />
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Skeleton className="h-[34px] rounded-md" />
        <Skeleton className="h-[34px] rounded-md" />
      </div>
    </div>
  );
}

export function TipsDesktopSkeleton() {
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className={DK_CARD}>
        <div className="flex h-[50px] items-center gap-6 border-b border-line px-6">
          {[84, 92, 58].map((w, i) => <Skeleton key={i} className="h-3" style={{ width: w }} delay={i * 60} />)}
        </div>
        <TipListSkeleton />
      </div>
      <div className={cn(DK_CARD, "hidden xl:block")}>
        <TipPanelSkeleton />
      </div>
    </div>
  );
}
