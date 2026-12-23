import { useEffect, useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { useQueries, useQuery } from "@tanstack/react-query";
import { CaretDown, CaretRight, Plus, Receipt } from "@phosphor-icons/react";
import { getBetMonths, getBets, ResultIdEnum, type BetItem, type BetMonthSummary } from "@/api/routes/get-bets";
import { AnimatedSignedCurrency } from "@/components/ui/animated-currency";
import { DeskError, DeskState } from "@/components/desktop/kit";
import { DeskModal } from "@/components/desktop/modal";
import { DK_CARD, DK_PRIMARY, DK_SECONDARY } from "@/components/desktop/styles";
import { useSettlementQueue } from "@/hooks/apostas/use-settlement";
import { usePlan } from "@/hooks/queries/use-plan";
import { betMonthsQueryKey, paramsFrom, useMonthBets, type BetsQueryFilters } from "@/hooks/apostas/use-bets-query";
import type { BulkSelection } from "@/hooks/apostas/use-bulk-selection";
import { groupBets, monthLabel } from "@/lib/bet-grouping";
import { formatInt } from "@/lib/format";
import { cn } from "@/lib/utils";
import { BetDay } from "./BetList";
import { BetPanel, SelectionPanel, type BetPanelActions } from "./BetPanel";
import { BulkBar } from "./BulkBar";
import { BetListSkeleton, BetPanelSkeleton } from "./ApostasDesktopSkeleton";

const TABS = [
  { label: "Todas", status: [] as string[] },
  { label: "Abertas", status: [String(ResultIdEnum.PENDING)] },
  { label: "Ganhas", status: [String(ResultIdEnum.WON)] },
  { label: "Perdidas", status: [String(ResultIdEnum.LOST)] },
];

// Abaixo disso não sobra largura pro painel de 360px: o detalhe vira janela.
const WIDE = "(min-width: 1280px)";
function useWide() {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia(WIDE);
      query.addEventListener("change", notify);
      return () => query.removeEventListener("change", notify);
    },
    () => window.matchMedia(WIDE).matches,
  );
}

/** Quantidade de cada aba, com os outros filtros aplicados. */
function useTabCounts(filters: BetsQueryFilters) {
  const results = useQueries({
    queries: TABS.map((tab) => {
      const tabFilters = { ...filters, statusFilter: tab.status };
      return { queryKey: betMonthsQueryKey(tabFilters), queryFn: () => getBetMonths(paramsFrom(tabFilters)) };
    }),
  });
  return results.map((r) => r.data?.reduce((sum, m) => sum + m.count, 0));
}

function ConferirLink() {
  const { data: queue } = useSettlementQueue();
  const { can } = usePlan();
  const n = queue?.suggestions ?? 0;
  const manual = can("settlement") ? (queue?.undecided ?? 0) : 0;
  if (!n && !manual) return null;
  return (
    <Link to={n ? "/settlement" : "/settlement?aba=mao"} className="ml-auto flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[13px] font-medium text-accent-text hover:underline">
      {n ? `${n} para conferir` : `${manual} para liquidar na mão`} <CaretRight size={13} weight="bold" />
    </Link>
  );
}

export interface ApostasDesktopProps extends BetPanelActions {
  filters: BetsQueryFilters;
  onStatusChange: (status: string[]) => void;
  months: BetMonthSummary[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  hasFilters: boolean;
  onClearFilters: () => void;
  onNew: () => void;
  selection: BulkSelection;
  bulkLoading: boolean;
  onBulkStatus: (resultId: ResultIdEnum) => void;
  onBulkDelete: () => void;
  /** "Ver aposta" das tips planilhadas (?aposta=ID). */
  openBetId: number | null;
  onOpenedBet: () => void;
}

export function ApostasDesktop({
  filters, onStatusChange, months, isLoading, isError, onRetry, hasFilters, onClearFilters, onNew,
  selection, bulkLoading, onBulkStatus, onBulkDelete, openBetId, onOpenedBet, ...panelActions
}: ApostasDesktopProps) {
  const wide = useWide();
  const counts = useTabCounts(filters);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [openId, setOpenId] = useState<number | null>(openBetId);

  useEffect(() => {
    if (!openBetId) return;
    setOpenId(openBetId);
    onOpenedBet();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openBetId]);

  // O mês mais recente abre sozinho; os outros só quando o usuário abre.
  const firstKey = months[0]?.month;
  const isMonthOpen = (key: string) => expanded[key] ?? key === firstKey;
  const loaded = useMonthBets(filters, months.map((m) => m.month).filter(isMonthOpen));
  const groups = months.map((m) => {
    const month = loaded.get(m.month);
    return {
      ...m,
      open: isMonthOpen(m.month),
      loading: !!month?.loading,
      days: month ? groupBets(month.bets).flatMap((g) => g.weeks.flatMap((w) => w.days)) : [],
    };
  });
  const bets = groups.flatMap((g) => g.days.flatMap((d) => d.bets));
  const orderedIds = bets.map((b) => b.id);

  // Aposta aberta por link pode não estar nos meses carregados: busca sozinha.
  const inList = bets.find((b) => b.id === openId);
  const single = useQuery({
    queryKey: ["bets", "one", openId],
    queryFn: async () => (await getBets({ betId: openId!, perPage: 1 })).data?.[0] ?? null,
    enabled: openId != null && !inList,
  });
  const openBet: BetItem | null = inList ?? (openId != null ? single.data ?? null : null);
  // No painel fixo sempre há uma aposta: a escolhida ou a primeira da lista.
  const panelBet = openBet ?? (wide ? bets[0] ?? null : null);

  const selectedBets = bets.filter((b) => selection.selected.has(b.id));
  const firstLoad = isLoading && months.length === 0;
  const empty = !firstLoad && !isError && months.length === 0;
  const activeTab = TABS.findIndex((t) => t.status.join() === filters.statusFilter.join());
  const actions: BetPanelActions = {
    ...panelActions,
    onDelete: (id) => {
      setOpenId(null);
      panelActions.onDelete(id);
    },
  };

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <section className={cn(DK_CARD, "min-w-0 pb-2")} aria-label="Lista de apostas">
        <div className="flex h-[50px] items-stretch gap-6 border-b border-line px-6">
          <div role="tablist" aria-label="Resultado" className="flex gap-6">
            {TABS.map((tab, i) => (
              <button
                key={tab.label}
                type="button"
                role="tab"
                aria-selected={activeTab === i}
                onClick={() => onStatusChange(tab.status)}
                className={cn(
                  "-mb-px flex items-center gap-1.5 border-b-2 text-[14px]",
                  activeTab === i ? "border-accent-text font-semibold text-foreground" : "border-transparent text-ink2 hover:text-foreground",
                )}
              >
                {tab.label}
                {counts[i] != null && <span className="text-[12px] font-normal tabular-nums text-ink3">{formatInt(counts[i]!)}</span>}
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center"><ConferirLink /></div>
        </div>

        {firstLoad && <BetListSkeleton />}
        {isError && months.length === 0 && <DeskError bare onRetry={onRetry} />}
        {empty && (
          <DeskState
            bare
            icon={<Receipt size={22} />}
            title={hasFilters ? "Nenhuma aposta encontrada" : "Nenhuma aposta ainda"}
            description={hasFilters ? "Nada com esses filtros." : "Cole o print do bilhete e ela aparece aqui."}
            action={
              hasFilters ? (
                <div className="flex gap-2">
                  <button type="button" onClick={onClearFilters} className={DK_SECONDARY}>Ver todo o período</button>
                  <button type="button" onClick={onNew} className={DK_PRIMARY}><Plus size={14} weight="bold" /> Nova aposta</button>
                </div>
              ) : (
                <button type="button" onClick={onNew} className={DK_PRIMARY}><Plus size={14} weight="bold" /> Nova aposta</button>
              )
            }
          />
        )}

        {groups.map((month) => (
          <div key={month.month}>
            {/* Um mês só no filtro: os dias bastam. */}
            {groups.length > 1 && (
              <button
                type="button"
                aria-expanded={month.open}
                onClick={() => setExpanded((prev) => ({ ...prev, [month.month]: !month.open }))}
                className="flex h-[46px] w-full items-center gap-2 border-y border-line bg-surface2/40 px-6 text-left"
              >
                {month.open ? <CaretDown size={13} className="text-ink3" /> : <CaretRight size={13} className="text-ink3" />}
                <span className="text-[14px] font-semibold">{monthLabel(month.month)}</span>
                <span className="text-[12px] tabular-nums text-ink3">{formatInt(month.count)} {month.count === 1 ? "aposta" : "apostas"}</span>
                <AnimatedSignedCurrency value={month.profit} className="ml-auto text-[13px] font-semibold" />
              </button>
            )}
            {month.open && month.days.length === 0 && month.loading && <BetListSkeleton />}
            {month.open && month.days.length === 0 && !month.loading && <DeskError bare onRetry={onRetry} />}
            {month.open && month.days.map((day) => (
              <BetDay key={day.key} day={day} selection={selection} orderedIds={orderedIds} openId={panelBet?.id ?? null} onOpen={(b) => setOpenId(b.id)} />
            ))}
          </div>
        ))}

        <BulkBar
          count={selection.selected.size}
          loading={bulkLoading}
          onSetStatus={onBulkStatus}
          onDelete={onBulkDelete}
          onClear={selection.clear}
        />
      </section>

      {wide && !empty && !(isError && months.length === 0) && (
        <aside className={cn(DK_CARD, "sticky top-6 max-h-[calc(100dvh-48px)] min-w-0 overflow-y-auto")} aria-label="Detalhe">
          {selectedBets.length > 0 ? (
            <SelectionPanel bets={selectedBets} />
          ) : panelBet ? (
            <BetPanel key={panelBet.id} bet={panelBet} {...actions} />
          ) : (
            <BetPanelSkeleton />
          )}
        </aside>
      )}

      {!wide && openBet && !selection.selectionMode && (
        <DeskModal open onClose={() => setOpenId(null)} title="Aposta" className="max-w-[360px]">
          <BetPanel key={openBet.id} bet={openBet} {...actions} />
        </DeskModal>
      )}
    </div>
  );
}
