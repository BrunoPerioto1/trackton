import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useSearchParams } from "react-router-dom";
import { MainLayout } from "@/components/layout/MainLayout";
import { ApostasGrouped } from "@/components/apostas/ApostasGrouped";
import { ApostaFormModal } from "@/components/apostas/ApostaFormModal";
import { pickImages } from "@/hooks/apostas/use-bet-slip-scan";
import { EditApostaModal } from "@/components/apostas/EditApostaModal";
import { ApostasFilter } from "@/components/apostas/ApostasFilter";
import { ConferenciaCallout } from "@/components/apostas/ConferenciaCallout";
import { MobileTopBar, SearchTopBar, UnderlineTabs } from "@/components/layout/MobileHeader";
import { ResultIdEnum } from "@/api/routes/get-bets";
import { BulkActionBar } from "@/components/apostas/BulkActionBar";
import { MobileFiltersSheet } from "@/components/apostas/MobileFiltersSheet";
import { useBulkSelection } from "@/hooks/apostas/use-bulk-selection";
import { exportBetsListCsv } from "@/lib/bet-exports";
import { takeSharedImages } from "@/lib/shared-images";
import { type BetItem } from "@/api/routes/get-bets";
import { useHouses } from "@/hooks/queries/use-houses";
import { paramsFrom, useBetMonths } from "@/hooks/apostas/use-bets-query";
import { useApostasFilters } from "@/hooks/apostas/use-apostas-filters";
import { useBetActions } from "@/hooks/apostas/use-bet-actions";
import { useProGate } from "@/hooks/queries/use-plan";
import { Button } from "@/components/ui/button";
import { DownloadSimple, MagnifyingGlass, Plus, SlidersHorizontal } from "@phosphor-icons/react";
import { HEADER_BUTTON, HEADER_BUTTON_SECONDARY } from "@/components/ui/toolbar";
import { cn } from "@/lib/utils";
import { actionToast } from "@/lib/action-toast";
import { tapHaptic } from "@/lib/haptics";
import { useIsMobile } from "@/hooks/use-mobile";
import { usePullToRefresh } from "@/hooks/use-pull-to-refresh";
import { PullToRefreshIndicator } from "@/components/ui/pull-to-refresh";
import { formatInt } from "@/lib/format";

export default function ApostasPage() {
  const isMobile = useIsMobile();
  const houses = useHouses();
  const filters = useApostasFilters();
  const selection = useBulkSelection();
  const proGate = useProGate();

  const [editAposta, setEditAposta] = useState<BetItem | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [pastedImages, setPastedImages] = useState<File[] | null>(null);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [mobileSearchExpanded, setMobileSearchExpanded] = useState(false);

  // Ctrl+V na lista abre o modal já lendo o print. Ignora colagem dentro de
  // campo de texto (a busca, por exemplo) e não faz nada com o modal aberto —
  // ali o próprio formulário já escuta o paste.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (createModalOpen || editModalOpen) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable='true']")) return;
      const files = pickImages(e.clipboardData);
      if (!files.length) return;
      e.preventDefault();
      setPastedImages(files);
      setCreateModalOpen(true);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [createModalOpen, editModalOpen]);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Print compartilhado pelo Android ("Compartilhar → Trackton"): o service
  // worker guardou a imagem e mandou pra cá com ?compartilhado=1. Abre a Nova
  // aposta já lendo o print, igual ao Ctrl+V, e tira o parâmetro da URL pra um
  // recarregar não repetir.
  const [searchParams, setSearchParams] = useSearchParams();
  useEffect(() => {
    if (searchParams.get("compartilhado") !== "1") return;
    void takeSharedImages().then((files) => {
      if (files.length) {
        setPastedImages(files);
        setCreateModalOpen(true);
      }
    });
    const next = new URLSearchParams(searchParams);
    next.delete("compartilhado");
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Meses com quantidade e lucro vêm do banco; as linhas só do mês aberto
  // (ApostasGrouped). Antes a tela baixava o filtro inteiro a cada troca.
  const monthsQuery = useBetMonths(filters.queryFilters);
  const months = monthsQuery.data ?? [];
  const total = months.reduce((sum, m) => sum + m.count, 0);

  const actions = useBetActions();
  // isPending, não isFetching: com a lista já em cache a tela aparece pronta e
  // a revalidação roda por baixo. Usar isFetching aqui traria o skeleton de
  // volta a cada volta pra tela — exatamente o que o cache veio evitar.
  const loading = monthsQuery.isPending || actions.mutating;

  // Antes o fetch limpava a seleção; agora a query é declarativa, então limpa
  // quando o conjunto exibido muda — trocar filtro com apostas marcadas
  // deixaria marcada uma aposta que nem está mais na lista.
  useEffect(() => {
    selection.clear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.statusFilter, filters.houseIds, filters.sportIds, filters.origins, filters.unmatched, filters.startDate, filters.endDate, filters.debouncedSearch]);

  useEffect(() => {
    if (!selection.selectionMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") selection.clear();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection.selectionMode, selection.clear]);

  // O input só existe depois que a busca abre, então o `focus()` precisa vir
  // no MESMO gesto do toque — daí o flushSync, que monta a barra antes do
  // handler terminar. Focar num efeito/timeout depois já está fora do gesto e
  // o iOS ignora, abrindo o campo sem o teclado.
  const toggleMobileSearch = () => {
    if (mobileSearchExpanded) {
      setMobileSearchExpanded(false);
      filters.setSearch("");
      return;
    }
    flushSync(() => setMobileSearchExpanded(true));
    searchInputRef.current?.focus();
  };

  // "Ver aposta" das tips planilhadas chega com ?aposta=ID: abre o detalhe.
  const [openBetId, setOpenBetId] = useState<number | null>(() => Number(searchParams.get("aposta")) || null);
  const clearOpenBet = () => {
    setOpenBetId(null);
    const next = new URLSearchParams(searchParams);
    next.delete("aposta");
    setSearchParams(next, { replace: true });
  };

  // Abas do celular: as três que mais se usa e Todas. Outra combinação (pela
  // folha de Status) deixa nenhuma marcada.
  const STATUS_TABS = [
    { value: "all", label: "Todas", status: [] as string[] },
    { value: "won", label: "Ganhas", status: [String(ResultIdEnum.WON)] },
    { value: "pending", label: "Abertas", status: [String(ResultIdEnum.PENDING)] },
    { value: "lost", label: "Perdidas", status: [String(ResultIdEnum.LOST)] },
  ];
  const statusTab =
    filters.statusFilter.length === 0
      ? "all"
      : (filters.statusFilter.length === 1 && STATUS_TABS.find((t) => t.status[0] === filters.statusFilter[0])?.value) || "other";

  // Puxar do topo substitui o botao de recarregar que saiu do header mobile.
  const pull = usePullToRefresh(actions.reload, isMobile);

  const filterProps = {
    houses,
    initialDateFrom: filters.startDate,
    initialDateTo: filters.endDate,
    initialSearchTerm: filters.searchTerm,
    initialStatus: filters.statusFilter,
    initialHouseIds: filters.houseIds,
    initialSportIds: filters.sportIds,
    initialOrigins: filters.origins,
    initialUnmatched: filters.unmatched,
    onSearch: filters.setSearch,
    onFilterStatus: filters.setStatus,
    onFilterHouses: filters.setHouses,
    onFilterSports: filters.setSports,
    onFilterOrigins: filters.setOrigins,
    onFilterUnmatched: filters.setUnmatched,
    onDateRangeChange: filters.setDateRange,
    onClearFilters: filters.clearFilters,
    isLoading: loading,
  };

  // A tela só tem as linhas dos meses abertos: o CSV busca o filtro inteiro.
  const exportCsv = () => {
    if (!proGate("csvExport", "Exportar CSV")) return;
    exportBetsListCsv(paramsFrom(filters.queryFilters)).catch(() =>
      actionToast.error({ description: "Não deu pra exportar agora. Tente de novo." })
    );
  };

  const listProps = {
    filters: filters.queryFilters,
    months,
    isLoading: loading,
    hasFilters: filters.hasFilters,
    onClearFilters: filters.clearFilters,
    onEdit: (a: BetItem) => { setEditAposta(a); setEditModalOpen(true); },
    onDuplicate: actions.duplicate,
    onFinalize: actions.finalizeOne,
  };

  return (
    <MainLayout
      title="Apostas"
      subtitle={`${formatInt(total)} registros`}
      inlineSubtitle
      hideBottomNav={selection.selectionMode}
      mobileFullBleed
      actions={
        <>
          <Button variant="secondary" size="sm" disabled={loading} onClick={exportCsv} className={HEADER_BUTTON_SECONDARY}>
            <DownloadSimple /> CSV
          </Button>
          {/* Abaixo de md quem cria é o FAB. */}
          <Button size="sm" onClick={() => setCreateModalOpen(true)} className={cn(HEADER_BUTTON, "hidden md:inline-flex")}>
            <Plus /> Nova aposta
          </Button>
        </>
      }
    >
      <PullToRefreshIndicator distance={pull.distance} refreshing={pull.refreshing} />

      {/* Celular: no topo só busca e globo; o resto dos filtros no ajuste. A
          seleção troca o topo (dentro da lista). */}
      {/* Na seleção o topo continua aqui por baixo (a barra de seleção fica
          fixa por cima): tirar ele mudava a altura e a lista pulava. */}
      {mobileSearchExpanded ? (
          <SearchTopBar
            value={filters.searchTerm}
            onChange={filters.setSearch}
            onCancel={toggleMobileSearch}
            inputRef={searchInputRef}
            placeholder="Buscar jogo, mercado ou casa"
          />
        ) : (
          <MobileTopBar
            title="Apostas"
            subtitle={`${formatInt(total)} ${total === 1 ? "registro" : "registros"}`}
            actions={
              <Button variant="icon" onClick={toggleMobileSearch} aria-label="Buscar apostas">
                <MagnifyingGlass />
              </Button>
            }
          >
            <UnderlineTabs
              tabs={STATUS_TABS}
              value={statusTab}
              onChange={(v) => filters.setStatus(STATUS_TABS.find((t) => t.value === v)!.status)}
              trailing={
                <Button variant="icon" onClick={() => setMobileFilterOpen(true)} aria-label="Filtrar apostas" className="relative h-10 w-10">
                  <SlidersHorizontal />
                  {filters.activeMobileFilterCount > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent-text" aria-hidden="true" />}
                </Button>
              }
            />
          </MobileTopBar>
        )}

      <div className="space-y-5 min-w-0 px-4 pt-4 sm:px-0 sm:pt-0">
        <ConferenciaCallout />
        {/* Breakpoint alinhado com o mobileHeader/sheets (isMobile, 640px) — antes
            usava md: (768px) e deixava 640-767px sem nenhum filtro visível. */}
        {!isMobile && <ApostasFilter {...filterProps} />}

        {/* Sem card em volta: a lista agrupada desenha as próprias divisões, e
            a caixa cinza só criava uma moldura dentro de outra. */}
        <div className="space-y-3 min-w-0">
          <ApostasGrouped
            {...listProps}
            selection={selection}
            onDelete={(id) => actions.deleteOne(id)}
            openBetId={openBetId}
            onOpenedBet={clearOpenBet}
          />
        </div>

        <ApostaFormModal
          open={createModalOpen}
          onClose={() => { setCreateModalOpen(false); setPastedImages(null); }}
          onApostaAdded={() => { setCreateModalOpen(false); setPastedImages(null); actions.reload(); }}
          pendingImage={pastedImages}
          onPendingImageConsumed={() => setPastedImages(null)}
        />
        {editAposta && (
          <EditApostaModal
            aposta={editAposta}
            isOpen={editModalOpen}
            onClose={() => { setEditModalOpen(false); setEditAposta(null); }}
            onApostaUpdated={() => { setEditModalOpen(false); setEditAposta(null); actions.reload(); }}
          />
        )}

      </div>

      {/* FAB mobile — substitui o botão "Nova aposta" do header em telas estreitas */}
      <Button
        size="fab"
        onClick={() => {
          tapHaptic();
          setCreateModalOpen(true);
        }}
        aria-label="Nova aposta"
        className={cn("fab-lift animate-pop-in md:hidden fixed right-4 z-40 h-16 w-16", selection.selectionMode && "hidden")}
        style={{ bottom: "calc(84px + env(safe-area-inset-bottom))" }}
      >
        <Plus weight="bold" />
      </Button>

      <MobileFiltersSheet
        open={mobileFilterOpen}
        onOpenChange={setMobileFilterOpen}
        value={filters.mobileFilterValue}
        houses={houses}
        onApply={filters.applyMobileFilters}
      />

      <BulkActionBar
        count={selection.selected.size}
        loading={actions.bulkLoading}
        onSetStatus={(resultId) => actions.bulkFinalize(Array.from(selection.selected), resultId, selection.clear)}
        onDelete={() => actions.bulkDelete(Array.from(selection.selected), selection.clear)}
        onCancel={selection.clearSelected}
      />
    </MainLayout>
  );
}
