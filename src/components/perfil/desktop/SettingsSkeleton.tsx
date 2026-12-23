import { Skeleton } from "@/components/ui/skeleton";
import { DK_CARD } from "@/components/desktop/styles";
import { cn } from "@/lib/utils";

function CardSkeleton({ rows = 0, fields = 0, delay = 0, tall }: { rows?: number; fields?: number; delay?: number; tall?: string }) {
  return (
    <div className={cn(DK_CARD, "p-6")}>
      <Skeleton className="h-3.5 w-32" delay={delay} />
      {tall && <Skeleton className={cn("mt-4 w-full rounded-lg", tall)} delay={delay + 40} />}
      {fields > 0 && (
        <div className="mt-4 grid gap-3" style={{ gridTemplateColumns: `repeat(${fields}, minmax(0,1fr))` }}>
          {Array.from({ length: fields }, (_, i) => (
            <div key={i}>
              <Skeleton className="h-3 w-20" delay={delay + i * 50} />
              <Skeleton className="mt-2 h-10 rounded-lg" delay={delay + i * 50} />
            </div>
          ))}
        </div>
      )}
      {rows > 0 && (
        <div className="mt-3">
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="flex h-[58px] items-center justify-between border-t border-line first:border-t-0">
              <span className="space-y-2">
                <Skeleton className="h-3 w-28" delay={delay + i * 50} />
                <Skeleton className="h-2.5 w-48" delay={delay + i * 50} />
              </span>
              <Skeleton className="h-[34px] w-28 rounded-lg" delay={delay + i * 50} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export type SettingsTab = "account" | "bank" | "dashboard" | "plan";

const BODY: Record<SettingsTab, React.ReactNode> = {
  account: (<><CardSkeleton fields={2} rows={1} /><CardSkeleton rows={1} delay={120} /><CardSkeleton rows={3} delay={240} /></>),
  bank: (<><CardSkeleton fields={3} /><CardSkeleton rows={2} delay={120} /><CardSkeleton rows={3} delay={240} /></>),
  dashboard: (<><CardSkeleton tall="h-[84px]" /><CardSkeleton rows={4} delay={120} /><CardSkeleton tall="h-[38px]" delay={240} /></>),
  plan: (<><CardSkeleton tall="h-[62px]" /><CardSkeleton rows={4} delay={120} /></>),
};

export function SettingsBodySkeleton({ tab }: { tab: SettingsTab }) {
  return (
    <div className="flex max-w-[920px] flex-col gap-5" role="status" aria-label="Carregando configurações">
      {BODY[tab]}
    </div>
  );
}

/** Enquanto o código da rota baixa: abas e corpo. */
export function SettingsPageSkeleton({ tab }: { tab: SettingsTab }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex h-9 items-start gap-6 border-b border-line">
        {[40, 92, 70, 36].map((w, i) => <Skeleton key={i} className="h-3" style={{ width: w }} delay={i * 50} />)}
      </div>
      <SettingsBodySkeleton tab={tab} />
    </div>
  );
}
