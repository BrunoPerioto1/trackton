import { lazy, Suspense, useState } from "react";
import { WarningCircle } from "@phosphor-icons/react";
import { EmptyState } from "@/components/ui/empty-state";
import { DashboardChecklist } from "@/components/dashboard/DashboardChecklist";
import { HouseMultiSelect } from "@/components/house/HouseMultiSelect";
import { useHouses } from "@/hooks/queries/use-houses";
import { useSports } from "@/hooks/queries/use-sports";
import { DashboardMobileView } from "@/components/dashboard/mobile/DashboardMobileView";
import { type DashboardFiltersDraft } from "@/components/dashboard/mobile/DashboardFiltersSheet";
import { DashboardMobileSkeleton } from "@/components/dashboard/mobile/DashboardMobileSkeleton";
import { DashboardDesktopSkeleton } from "@/components/dashboard/DashboardDesktopSkeleton";
import { MainLayout } from "@/components/layout/MainLayout";
import { PeriodPopover } from "@/components/dashboard/PeriodPopover";
import { Button } from "@/components/ui/button";
import { useDashboardFilters, type DatePreset } from "@/hooks/dashboard/use-dashboard-filters";
import { useDashboardData } from "@/hooks/dashboard/use-dashboard-data";
import { useIsMobile } from "@/hooks/use-mobile";
import { Calendar as CalendarIcon, Plus } from "@phosphor-icons/react";
import { DK_CONTROL, DK_PRIMARY } from "@/components/desktop/styles";
import { DeskError } from "@/components/desktop/kit";
import { useInvalidateBetData } from "@/hooks/queries/use-invalidate";
import { cn } from "@/lib/utils";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { usePlan } from "@/hooks/queries/use-plan";
import { AccessGlobe } from "@/components/layout/AccessGlobe";

const ApostaFormModal = lazy(() =>
  import("@/components/apostas/ApostaFormModal").then((m) => ({ default: m.ApostaFormModal })),
);

/** "1 a 22 dez", "1 nov a 22 dez"; com o ano quando não é o atual. */
function rangeLabel(from: string, to: string) {
  const today = format(new Date(), "yyyy-MM-dd");
  // Mês em andamento vai até o fim do mês; o botão mostra até hoje.
  const end = parseISO(to > today && from <= today ? today : to);
  const start = parseISO(from);
  const year = end.getFullYear() === new Date().getFullYear() ? "" : " yyyy";
  const sameMonth = format(start, "yyyy-MM") === format(end, "yyyy-MM");
  const startText = sameMonth ? format(start, "d") : format(start, start.getFullYear() === end.getFullYear() ? "d MMM" : "d MMM yyyy", { locale: ptBR });
  return `${startText} a ${format(end, "d MMM" + year, { locale: ptBR })}`;
}

// Sob demanda: o desktop puxa o recharts (~110 kB gzip) que o celular não usa.
const DashboardDesktopView = lazy(() =>
  import("@/components/dashboard/DashboardDesktopView").then((m) => ({ default: m.DashboardDesktopView })),
);

interface DashboardPageContentProps {
  hasNoBets: boolean;
  ready: boolean;
  error: boolean;
  onRetry: () => void;
  desktopView: React.ReactNode;
  // Em telas estreitas o corpo do dashboard é outro (card único do mobile);
  // os estados de carregando/sem apostas continuam sendo os mesmos.
  mobileView?: React.ReactNode;
}

function DashboardPageContent({
  hasNoBets,
  ready,
  error,
  onRetry,
  desktopView,
  mobileView,
}: DashboardPageContentProps) {
  if (error) {
    if (!mobileView) return <DeskError onRetry={onRetry} />;
    return <div role="alert">
      <EmptyState
        icon={<WarningCircle size={30} />}
        title="Não foi possível carregar o dashboard"
        description="Verifique sua conexão e tente de novo."
        action={<Button onClick={onRetry}>Tentar novamente</Button>}
      />
    </div>;
  }
  if (!ready) {
    // `mobileView` so vem preenchido em tela estreita — e o sinal de que o
    // esqueleto certo e o do layout mobile, e nao o spinner generico.
    return mobileView ? <DashboardMobileSkeleton /> : <DashboardDesktopSkeleton />;
  }

  if (ready && hasNoBets) {
    if (mobileView) {
      return (
        <div className="px-5 pt-6 pb-8">
          <NewAccountHeader />
          <div className="mt-7"><DashboardChecklist mobile /></div>
        </div>
      );
    }
    return <DashboardChecklist />;
  }

  return <>{mobileView ?? desktopView}</>;
}

/** Topo do Início numa conta nova: sem filtro (não há o que filtrar), só o plano. */
function NewAccountHeader() {
  const { plan } = usePlan();
  const daysLeft = plan?.proUntil ? Math.max(0, differenceInCalendarDays(parseISO(plan.proUntil), new Date())) : null;
  const subtitle = !plan
    ? null
    : plan.plan === "pro"
      ? daysLeft === null
        ? "Plano Pro"
        : `${plan.subscription ? "Pro" : "Teste do Pro"} · faltam ${daysLeft} ${daysLeft === 1 ? "dia" : "dias"}`
      : "Plano Grátis";
  return (
    <header className="flex items-start gap-2">
      <div className="min-w-0 flex-1">
        <h1 className="text-[32px] font-bold leading-tight tracking-tight">Início</h1>
        {subtitle && <p className="mt-0.5 truncate text-[15px] text-zinc-400">{subtitle}</p>}
      </div>
      <AccessGlobe />
    </header>
  );
}

export function DashboardPage() {
  const isMobile = useIsMobile();
  const { filters, preset, setPreset, setCustomRange, setHouseIds, setSportIds, firstBetDate, hasNoBets, ready } =
    useDashboardFilters();
  const { metrics, dailyData, loading, stale, error, reload } = useDashboardData(filters);
  const houses = useHouses();
  const sports = useSports();

  // "Aplicar" do sheet de filtros do mobile: os setters rodam no mesmo handler,
  // então o React junta tudo num render só e o react-query dispara uma única
  // leva de requisições (a chave é por valor — nada mudou, nada busca).
  const applyMobileFilters = (next: DashboardFiltersDraft) => {
    if (next.preset === "custom") setCustomRange(next.startDate, next.endDate);
    else setPreset(next.preset);
    setHouseIds(next.houseIds);
    setSportIds(next.sportIds);
  };

  const invalidate = useInvalidateBetData();
  const [newBet, setNewBet] = useState(false);

  // Filtros do topo só no desktop: o header do mobile é a própria tela
  // (mobileFullBleed) e lá os filtros ficam no DashboardFiltersSheet.
  const headerActions = (
    <>
      <PeriodPopover
        preset={preset}
        firstBetDate={firstBetDate}
        from={filters.startDate}
        to={filters.endDate}
        onSelect={setPreset}
        onCustomRange={setCustomRange}
        icon={<CalendarIcon size={14} />}
        label={preset === "allTime" ? "Tudo" : rangeLabel(filters.startDate, filters.endDate)}
        className={cn(DK_CONTROL, "text-foreground")}
      />
      {!hasNoBets && (
        <>
          <HouseMultiSelect
            className={cn(DK_CONTROL, "text-[13px]")}
            houses={houses}
            selected={filters.houseIds}
            onChange={setHouseIds}
            label=""
            allLabel="Todas as casas"
            align="end"
          />
          <HouseMultiSelect
            className={cn(DK_CONTROL, "text-[13px]")}
            houses={sports}
            selected={filters.sportIds}
            onChange={setSportIds}
            label=""
            noun={["esporte", "esportes"]}
            allLabel="Todos os esportes"
            align="end"
          />
        </>
      )}
      <button type="button" onClick={() => setNewBet(true)} className={DK_PRIMARY}>
        <Plus size={14} /> Nova aposta
      </button>
    </>
  );

  return (
    <MainLayout
      title="Dashboard"
      // No mobile a tela é edge-to-edge e o próprio conteúdo já se apresenta
      // ("Resultado" + chip de período), então não há header. Quem aplica isso
      // só abaixo de 640px é o CSS dentro do MainLayout, não este booleano.
      mobileFullBleed
      actions={headerActions}
    >
      <DashboardPageContent
        hasNoBets={hasNoBets}
        ready={ready && !loading}
        error={error}
        onRetry={reload}
        desktopView={
          <Suspense fallback={<DashboardDesktopSkeleton />}>
            <DashboardDesktopView
              filters={filters}
              preset={preset}
              metrics={metrics}
              dailyData={dailyData}
              onPresetChange={setPreset}
            />
          </Suspense>
        }
        mobileView={
          isMobile ? (
            <DashboardMobileView
              filters={filters}
              preset={preset}
              firstBetDate={firstBetDate}
              metrics={metrics}
              dailyData={dailyData}
              stale={stale}
              houses={houses}
              sports={sports}
              onPresetChange={setPreset}
              onApplyFilters={applyMobileFilters}
            />
          ) : undefined
        }
      />

      {newBet && (
        <Suspense fallback={null}>
          <ApostaFormModal
            open
            onClose={() => setNewBet(false)}
            onApostaAdded={() => {
              setNewBet(false);
              void invalidate();
            }}
          />
        </Suspense>
      )}
    </MainLayout>
  );
}
