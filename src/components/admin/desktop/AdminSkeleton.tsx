import { Skeleton } from "@/components/ui/skeleton";
import { DK_CARD } from "@/components/desktop/styles";
import { cn } from "@/lib/utils";

export function AdminRowsSkeleton({ rows = 8, height = "h-[52px]" }: { rows?: number; height?: string }) {
  return (
    <div role="status" aria-label="Carregando">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={cn("flex items-center gap-3 border-t border-line px-6 first:border-t-0", height)}>
          <Skeleton className="size-7 shrink-0 rounded-md" delay={i * 50} />
          <Skeleton className="h-3" style={{ width: `${18 + (i % 4) * 5}%` }} delay={i * 50} />
          <Skeleton className="ml-auto h-3 w-20" delay={i * 50} />
          <Skeleton className="h-3 w-12" delay={i * 50} />
        </div>
      ))}
    </div>
  );
}

export function PipelineSkeleton() {
  return (
    <div className="flex flex-col gap-5" role="status" aria-label="Carregando o pipeline">
      <div className={cn(DK_CARD, "overflow-hidden")}>
        <div className="flex h-[50px] items-center px-6"><Skeleton className="h-3.5 w-44" /></div>
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex h-[42px] items-center justify-between border-t border-line px-6">
            <Skeleton className="h-3 w-72" delay={i * 60} />
            <Skeleton className="h-2.5 w-20" delay={i * 60} />
          </div>
        ))}
      </div>
      {[0, 1, 2].map((g) => (
        <div key={g} className={cn(DK_CARD, "grid h-[104px] grid-cols-[240px_repeat(3,minmax(0,1fr))] divide-x divide-line")}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex flex-col justify-center gap-2.5 px-6">
              <Skeleton className="h-3 w-20" delay={g * 80 + i * 40} />
              <Skeleton className={cn("h-3", i ? "h-6 w-24" : "w-40")} delay={g * 80 + i * 40} />
              {i > 0 && <Skeleton className="h-2.5 w-28" delay={g * 80 + i * 40} />}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export type AdminTab = "pipeline" | "houses" | "users" | "scanner" | "tips";

/** Enquanto o código da rota baixa: abas e corpo. */
export function AdminPageSkeleton({ tab }: { tab: AdminTab }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex h-9 items-start gap-6 border-b border-line">
        {[56, 40, 58, 52].map((w, i) => <Skeleton key={i} className="h-3" style={{ width: w }} delay={i * 50} />)}
      </div>
      {tab === "pipeline" ? (
        <PipelineSkeleton />
      ) : (
        <div className={cn("grid items-start gap-6", tab === "users" && "xl:grid-cols-[minmax(0,1fr)_360px]")}>
          <div className={cn(DK_CARD, "overflow-hidden")}>
            <div className="h-[52px] border-b border-line" />
            <AdminRowsSkeleton height={tab === "users" ? "h-[58px]" : "h-[52px]"} />
          </div>
          {tab === "users" && <div className={cn(DK_CARD, "hidden h-[428px] xl:block")} />}
        </div>
      )}
    </div>
  );
}
