import { MainLayout } from "@/components/layout/MainLayout";
import { PullToRefreshIndicator } from "@/components/ui/pull-to-refresh";
import { usePullToRefresh } from "@/hooks/use-pull-to-refresh";
import { useIsMobile } from "@/hooks/use-mobile";
import { PipelineDesktop } from "@/components/admin/desktop/PipelineDesktop";
import { PageHeader } from "@/components/ui/page-header";
import { PipelineHealth, PipelineSummary } from "@/components/admin/PipelineHealth";
import { useAdminOverview } from "@/hooks/queries/use-admin";
import { formatSaoPaulo } from "@/lib/admin-health";

export default function AdminPage() {
  const isMobile = useIsMobile();
  const overview = useAdminOverview();
  // No celular o gesto substitui o botão, como nas outras telas do app.
  const pull = usePullToRefresh(() => overview.refetch(), isMobile);

  // `dataUpdatedAt` em vez de um Date.now() guardado à parte: quem sabe quando
  // o número na tela chegou é o cache, não a tela.
  const updatedAt = overview.dataUpdatedAt ? formatSaoPaulo(new Date(overview.dataUpdatedAt).toISOString()) : "—";

  if (!isMobile) return <PipelineDesktop />;

  return (
    <MainLayout
      title="Admin"
      subtitle="Pipeline"
      mobileHeader={
        // Sem botão de atualizar: no celular quem atualiza é o puxar pra baixo.
        <PageHeader back="/profile" title="Pipeline" subtitle={`atualizado ${updatedAt.slice(-5)} · horário de Brasília`} />
      }
    >
      <PullToRefreshIndicator distance={pull.distance} refreshing={pull.refreshing} />

      <div className="space-y-4">
        {overview.data && <PipelineSummary data={overview.data} />}
        <PipelineHealth
          data={overview.data}
          isPending={overview.isPending}
          isError={overview.isError}
          onRetry={() => void overview.refetch()}
        />
      </div>
    </MainLayout>
  );
}
