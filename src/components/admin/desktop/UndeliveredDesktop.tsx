import { Link } from "react-router-dom";
import { ArrowLeft, PaperPlaneTilt } from "@phosphor-icons/react";
import { DeskError, DeskState } from "@/components/desktop/kit";
import { DK_SECONDARY } from "@/components/desktop/styles";
import { useAdminOverview } from "@/hooks/queries/use-admin";
import { formatSaoPaulo } from "@/lib/admin-health";
import { formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AdminCard, AdminLayout, Badge } from "./AdminLayout";
import { AdminRowsSkeleton } from "./AdminSkeleton";

/** Tips das últimas 24h que não geraram DM. */
export function UndeliveredDesktop() {
  const { data, isPending, isError, refetch } = useAdminOverview();
  const tips = data?.undeliveredTips ?? [];

  return (
    <AdminLayout
      actions={
        <Link to="/admin/pipeline" className={DK_SECONDARY}>
          <ArrowLeft size={14} /> Pipeline
        </Link>
      }
    >
      <AdminCard label="Tips sem entrega">
        <div className="border-b border-line px-6 py-4">
          <h2 className="text-[15px] font-semibold">
            Tips sem entrega
            {data && <span className="ml-2 text-[13px] font-normal text-ink3">{tips.length} nas últimas 24h · {data.undeliveredExpected ?? 0} deveriam ter chegado em alguém</span>}
          </h2>
          <p className="mt-1.5 max-w-[720px] text-[12px] text-ink3">
            Tip abaixo do filtro de % de todo mundo não entrega, e isso é o filtro funcionando. As marcadas passariam pelo
            filtro de alguém que recebe DM hoje. O fan-out também pula quem saiu do grupo de Tips, o que daqui não dá para ver.
          </p>
        </div>
        {isPending ? (
          <AdminRowsSkeleton rows={5} height="h-[96px]" />
        ) : isError ? (
          <DeskError bare onRetry={() => void refetch()} />
        ) : tips.length === 0 ? (
          <DeskState bare icon={<PaperPlaneTilt size={22} />} title="Nenhuma tip ficou sem entrega" description="Todas as tips das últimas 24h viraram DM para alguém." />
        ) : (
          <ul className="divide-y divide-line">
            {tips.map((tip) => (
              <li key={tip.id} className="px-6 py-3.5">
                <div className="mb-1.5 flex items-center gap-2">
                  <span className={cn("text-[13px] font-semibold tabular-nums", tip.expectedDelivery && "text-warning")}>
                    {tip.percent === null ? "sem %" : formatPercent(tip.percent / 100, { decimals: 2, minDecimals: 0 })}
                  </span>
                  {tip.expectedDelivery && <Badge tone="warn">deveria ter entregue</Badge>}
                  <span className="ml-auto text-[12px] tabular-nums text-ink3">{formatSaoPaulo(tip.createdAt)}</span>
                </div>
                {/* O texto vem do Telegram com as quebras de quem escreveu. */}
                <p className="whitespace-pre-line text-[13px] leading-relaxed text-ink2">{tip.text}</p>
              </li>
            ))}
          </ul>
        )}
      </AdminCard>
    </AdminLayout>
  );
}
