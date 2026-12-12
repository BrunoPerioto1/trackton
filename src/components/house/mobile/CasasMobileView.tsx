import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Buildings, CaretRight, SlidersHorizontal, WarningCircle } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { ListCardSkeleton, Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { HouseBalanceDto } from "@/api/routes/get-houses";
import { useHouseBalances, useHouseMetrics } from "@/hooks/queries/use-houses";
import { useInvalidateBetData } from "@/hooks/queries/use-invalidate";
import { useHouseFilters } from "@/hooks/house/use-house-filters";
import { useHousePanel } from "@/hooks/house/use-house-panel";
import { usePerformanceColor } from "@/hooks/use-performance-color";
import { actionToast } from "@/lib/action-toast";
import { usePullToRefresh } from "@/hooks/use-pull-to-refresh";
import { PullToRefreshIndicator } from "@/components/ui/pull-to-refresh";
import { MobileTopBar } from "@/components/layout/MobileHeader";
import { BottomSheet } from "@/components/apostas/BottomSheet";
import { HouseStack, RowGroup, SelectRow, SheetButton, SheetChip, SheetChipRow, SheetClear, SheetSection } from "@/components/ui/sheet-parts";
import { HouseRowMobile } from "./HouseRowMobile";
import type { HouseSortMobile } from "./HouseFiltersBar";
import { CasaSheet } from "@/components/apostas/CasaSheet";
import { metricsFromBalances } from "@/lib/house-metrics";
import { staleDaysFrom } from "@/lib/house-activity";
import { groupHouses, houseMoney } from "@/lib/house-groups";
import { formatInt, formatMoney, houseDisplayName } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useMe } from "@/hooks/queries/use-me";
import { HouseActionsSheet } from "./HouseActionsSheet";
import { NovaMovimentacaoSheet } from "./NovaMovimentacaoSheet";
import { HouseDetailScreen } from "./HouseDetailScreen";
import { SaqueLoteModal } from "../SaqueLoteModal";

// Referencia estavel: `?? []` inline criaria array novo a cada render e
// invalidaria os useMemo que dependem de `houses`.
const EMPTY_HOUSES: HouseBalanceDto[] = [];

export function CasasMobileView() {
  const navigate = useNavigate();
  const { me } = useMe();
  const staleDays = staleDaysFrom(me?.staleHouseDays);

  const balancesQuery = useHouseBalances();
  const metricsQuery = useHouseMetrics();
  const invalidate = useInvalidateBetData();

  const houses = balancesQuery.data ?? EMPTY_HOUSES;
  const metrics = metricsQuery.data ?? null;
  const loading = balancesQuery.isPending || metricsQuery.isPending;
  const hasError = balancesQuery.isError || metricsQuery.isError;

  const filters = useHouseFilters(houses);
  const panel = useHousePanel(houses);

  const [actionsHouse, setActionsHouse] = useState<HouseBalanceDto | null>(null);
  const [novaMov, setNovaMov] = useState<{ house: HouseBalanceDto; type?: "DEPOSIT" | "WITHDRAWAL" } | null>(null);
  const color = usePerformanceColor();
  const [saqueOpen, setSaqueOpen] = useState(false);

  // Puxar do topo recarrega saldos e métricas — a tela não tem botão de
  // recarregar e ficava só no cache até a próxima navegação. Desligado com uma
  // tela empilhada por cima: lá quem rola é o painel, não a página.
  const pull = usePullToRefresh(invalidate, !panel.panel);

  useEffect(() => {
    if (balancesQuery.isError || metricsQuery.isError) {
      actionToast.error({ title: "Erro ao carregar dados", description: "Não foi possível carregar as informações das casas de apostas." });
    }
  }, [balancesQuery.isError, metricsQuery.isError]);

  // Com casas escolhidas o topo passa a somar só a seleção — o /metrics do
  // servidor soma todas, e o número brigaria com a lista logo abaixo.
  const shownMetrics =
    filters.houseIds.length > 0 ? metricsFromBalances(filters.filteredHouses) : metrics;
  const withBalanceCount = (filters.houseIds.length > 0 ? filters.filteredHouses : houses).filter(
    (h) => houseMoney(h).available > 0
  ).length;

  // Dois grupos: em uso e paradas (as sem uso entram nas paradas). Paradas
  // mostram as 3 mais recentes; o resto abre em "Ver as N".
  const [showAllStopped, setShowAllStopped] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const grupos = groupHouses(filters.filteredHouses, staleDays);
  const emUso = grupos.find((g) => g.id === "inUse")?.houses ?? [];
  const paradas = grupos.filter((g) => g.id !== "inUse").flatMap((g) => g.houses);
  const paradasVisiveis = showAllStopped
    ? paradas
    : [...paradas].sort((a, b) => new Date(b.lastBetAt ?? 0).getTime() - new Date(a.lastBetAt ?? 0).getTime()).slice(0, 3);
  const sortLabel = SORT_LABEL[filters.sort] ?? "Saldo";
  const activeFilters = filters.onlyNegative || filters.onlyWithBalance || filters.houseIds.length > 0;

  const groupHeader = (label: string, count: number, action?: React.ReactNode) => (
    <div className="flex items-center justify-between px-1">
      <h2 className="text-sm font-medium uppercase tracking-[0.08em] text-zinc-500">
        {label} <span className="tabular-nums">{count}</span>
      </h2>
      {action}
    </div>
  );

  return (
    <div>
      <PullToRefreshIndicator distance={pull.distance} refreshing={pull.refreshing} />
      <MobileTopBar title="Casas" />

      <div className="space-y-6 px-4 pt-3">
        {loading ? (
          <div className="space-y-6" aria-busy="true" aria-label="Carregando casas">
            {/* Saldo grande, depois o grupo Em uso com a ordem à direita. */}
            <div className="px-1">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="mt-2 h-11 w-56" delay={60} />
              <Skeleton className="mt-2.5 h-4 w-52" delay={90} />
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-10 w-24 rounded-full" />
              </div>
              <ListCardSkeleton avatar rows={5} delay={120} />
            </div>
          </div>
        ) : hasError ? (
          <div role="alert">
            <EmptyState
              bare
              icon={<WarningCircle size={28} />}
              title="Não foi possível carregar as casas"
              description="Verifique sua conexão e tente de novo."
              action={<Button variant="secondary" onClick={() => invalidate()}>Tentar novamente</Button>}
            />
          </div>
        ) : (
          <>
            {shownMetrics && (
              <section className="px-1 animate-rise stagger">
                <p className="text-[15px] text-zinc-400">Saldo em {formatInt(withBalanceCount)} {withBalanceCount === 1 ? "casa" : "casas"}</p>
                <p className="mt-1 text-[44px] font-bold leading-none tracking-tight tabular-nums">
                  <AnimatedNumber value={shownMetrics.totalBalance} format={formatMoney} />
                </p>
                <p className="mt-2 text-[15px] tabular-nums" style={{ color: color(shownMetrics.consolidatedProfit) }}>
                  {formatMoney(shownMetrics.consolidatedProfit, { signed: true })} de lucro desde o início
                </p>
              </section>
            )}

            {shownMetrics && shownMetrics.negativeHouses > 0 && !filters.onlyNegative && (
              <button
                type="button"
                onClick={() => filters.setShow("negative")}
                className="press flex min-h-14 w-full items-center gap-3 rounded-2xl bg-danger/[0.1] px-5 text-left"
              >
                <WarningCircle size={22} className="shrink-0 text-danger" />
                <span className="min-w-0 flex-1 truncate text-[17px] font-medium tabular-nums">
                  {formatInt(shownMetrics.negativeHouses)} a conferir · {formatMoney(shownMetrics.negativeAmount)}
                </span>
                <CaretRight size={18} className="shrink-0 text-danger" />
              </button>
            )}

            {filters.filteredHouses.length === 0 ? (
              <EmptyState
                icon={<Buildings size={30} />}
                title="Nenhuma casa encontrada"
                description={filters.hasFilters ? "Nenhuma casa corresponde aos filtros aplicados." : "Nenhuma casa com apostas ou movimentações ainda."}
                action={filters.hasFilters ? <Button variant="secondary" onClick={filters.clear}>Limpar filtros</Button> : undefined}
              />
            ) : (
              <>
                {filters.onlyWithBalance && (
                  <div className="-mb-2 flex items-center justify-end">
                    <button type="button" onClick={() => setSaqueOpen(true)} className="press inline-flex h-11 items-center gap-1 text-[15px] font-semibold text-accent-text">
                      Selecionar para sacar <CaretRight size={14} weight="bold" />
                    </button>
                  </div>
                )}
                {(emUso.length > 0 || paradas.length === 0) && (
                  <section className="space-y-3">
                    {groupHeader(
                      filters.onlyNegative ? "A conferir" : "Em uso",
                      emUso.length,
                      <button
                        type="button"
                        onClick={() => setFilterOpen(true)}
                        className={cn(
                          "press relative flex h-10 items-center gap-2 rounded-full bg-foreground/[0.07] px-4 text-[15px] font-medium",
                          activeFilters ? "text-accent-text" : "text-zinc-300",
                        )}
                      >
                        <SlidersHorizontal size={18} /> {sortLabel}
                      </button>,
                    )}
                    <div className="overflow-hidden rounded-2xl bg-card divide-y divide-foreground/[0.06]">
                      {emUso.map((house, index) => (
                        <HouseRowMobile key={house.houseId} index={index} house={house} onTap={() => panel.pushDetail(house)} onLongPress={() => setActionsHouse(house)} />
                      ))}
                    </div>
                  </section>
                )}
                {paradas.length > 0 && (
                  <section className="space-y-3 pb-4">
                    {groupHeader(
                      "Paradas",
                      paradas.length,
                      emUso.length === 0 ? (
                        <button type="button" onClick={() => setFilterOpen(true)} className="press flex h-10 items-center gap-2 rounded-full bg-foreground/[0.07] px-4 text-[15px] font-medium text-zinc-300">
                          <SlidersHorizontal size={18} /> {sortLabel}
                        </button>
                      ) : undefined,
                    )}
                    <div className="overflow-hidden rounded-2xl bg-card divide-y divide-foreground/[0.06]">
                      {paradasVisiveis.map((house, index) => (
                        <HouseRowMobile key={house.houseId} stopped index={index} house={house} onTap={() => panel.pushDetail(house)} onLongPress={() => setActionsHouse(house)} />
                      ))}
                      {paradas.length > 3 && (
                        <button type="button" onClick={() => setShowAllStopped((v) => !v)} className="press flex h-14 w-full items-center justify-center text-[17px] font-medium text-accent-text">
                          {showAllStopped ? "Mostrar só 3" : `Ver as ${formatInt(paradas.length)} paradas`}
                        </button>
                      )}
                    </div>
                  </section>
                )}
              </>
            )}
          </>
        )}
      </div>

      <CasasFilterSheet open={filterOpen} onOpenChange={setFilterOpen} filters={filters} />

      <HouseActionsSheet
        house={actionsHouse}
        onClose={() => setActionsHouse(null)}
        onNewTransaction={(h) => {
          setActionsHouse(null);
          setNovaMov({ house: h });
        }}
        onViewBets={(h) => navigate(`/bets?houseId=${h.houseId}&period=tudo`)}
        onOpenHistory={(h) => {
          setActionsHouse(null);
          panel.pushDetail(h);
        }}
      />

      <SaqueLoteModal
        isOpen={saqueOpen}
        onClose={() => { setSaqueOpen(false); invalidate(); }}
        houses={filters.filteredHouses}
      />

      <NovaMovimentacaoSheet
        house={novaMov?.house ?? null}
        initialType={novaMov?.type}
        onClose={() => setNovaMov(null)}
        onSuccess={() => {
          setNovaMov(null);
          invalidate();
          actionToast.success({ title: "Movimentação registrada" });
        }}
      />

      {(panel.panel === "detail" || panel.panel === "history") && panel.house && (
        <HouseDetailScreen
          house={houses.find((h) => h.houseId === panel.house!.houseId) ?? panel.house}
          onBack={panel.pop}
          onNewTransaction={(house, type) => setNovaMov({ house, type })}
          onMore={setActionsHouse}
        />
      )}
    </div>
  );
}

const SORT_LABEL: Partial<Record<HouseSortMobile, string>> = { balance: "Saldo", profit: "Lucro", bets: "Apostas", name: "Nome" };

/** Abre pelo botão do grupo: o que era chip solto, o select de casas e o Ordenar, numa folha só. */
function CasasFilterSheet({ open, onOpenChange, filters }: { open: boolean; onOpenChange: (o: boolean) => void; filters: ReturnType<typeof useHouseFilters> }) {
  const [show, setShow] = useState<"all" | "balance" | "negative">("all");
  const [houseIds, setHouseIds] = useState<number[]>([]);
  const [sort, setSort] = useState<HouseSortMobile>("balance");
  const [casaOpen, setCasaOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    setShow(filters.onlyNegative ? "negative" : filters.onlyWithBalance ? "balance" : "all");
    setHouseIds(filters.houseIds);
    setSort(filters.sort);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const selected = houseIds.map((id) => filters.houseOptions.find((h) => h.id === id)?.name).filter((n): n is string => !!n);
  // Mesma conta do filtro de verdade, no rascunho: quantas casas sobram.
  const count = filters.houseOptions.length === 0 ? 0 : filters.countFor({ show, houseIds });

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      hideClose
      title="Filtrar casas"
      action={
        <SheetClear
          onClick={() => {
            setShow("all");
            setHouseIds([]);
            setSort("balance");
          }}
          disabled={show === "all" && !houseIds.length && sort === "balance"}
        />
      }
      footer={
        <SheetButton
          onClick={() => {
            filters.setShow(show);
            filters.setHouseIds(houseIds);
            filters.setSort(sort);
            onOpenChange(false);
          }}
        >
          Ver {formatInt(count)} {count === 1 ? "casa" : "casas"}
        </SheetButton>
      }
    >
      <div className="space-y-6 pb-4">
        <SheetSection label="Mostrar">
          <SheetChipRow>
            {([
              ["all", "Todas"],
              ["balance", "Com saldo"],
              ["negative", "Negativas"],
            ] as const).map(([value, label]) => (
              <SheetChip key={value} active={show === value} onClick={() => setShow(value)}>
                {label}
              </SheetChip>
            ))}
          </SheetChipRow>
        </SheetSection>
        <SheetSection label="Casas">
          <RowGroup>
            <SelectRow
              icon={Buildings}
              label="Casas"
              preview={<HouseStack names={selected} />}
              value={selected.length === 0 ? "Todas" : selected.length === 1 ? houseDisplayName(selected[0]) : `${selected.length} casas`}
              active={selected.length > 0}
              onClick={() => setCasaOpen(true)}
            />
          </RowGroup>
        </SheetSection>
        <SheetSection label="Ordenar por">
          <SheetChipRow>
            {(Object.entries(SORT_LABEL) as [HouseSortMobile, string][]).map(([value, label]) => (
              <SheetChip key={value} active={sort === value} onClick={() => setSort(value)}>
                {label}
              </SheetChip>
            ))}
          </SheetChipRow>
        </SheetSection>
      </div>
      <CasaSheet open={casaOpen} onOpenChange={setCasaOpen} houses={filters.houseOptions} houseIds={houseIds} onChange={setHouseIds} />
    </BottomSheet>
  );
}
