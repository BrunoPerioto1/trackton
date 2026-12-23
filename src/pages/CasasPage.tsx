import { houseMoney } from "@/lib/house-groups";
import { MainLayout } from "@/components/layout/MainLayout";
import { HousesDesktop } from "@/components/house/desktop/HousesDesktop";
import { CasasMobileView } from "@/components/house/mobile/CasasMobileView";
import { useHouseBalances } from "@/hooks/queries/use-houses";
import { useIsMobile } from "@/hooks/use-mobile";
import { formatInt } from "@/lib/format";

export function CasasPage() {
  const isMobile = useIsMobile();
  // Mesma query das views (cacheada) — evita o vaivém de estado só pra contar
  // linhas no cabeçalho.
  const houses = useHouseBalances().data ?? [];
  const withBalance = houses.filter((h) => houseMoney(h).available > 0).length;
  const subtitle = `${formatInt(houses.length)} casas · ${formatInt(withBalance)} com saldo`;

  // O desktop monta o próprio cabeçalho: os filtros e ações dependem da tela.
  if (!isMobile) return <HousesDesktop />;

  return (
    <MainLayout
      title="Casas de apostas"
      subtitle={subtitle}
      // Celular: o topo (título e globo) mora na própria lista.
      mobileFullBleed
    >
      <CasasMobileView />
    </MainLayout>
  );
}
