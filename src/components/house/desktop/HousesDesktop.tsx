import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Buildings, MagnifyingGlass, Plus, SortAscending } from "@phosphor-icons/react";
import { MainLayout } from "@/components/layout/MainLayout";
import { DeskError, DeskState } from "@/components/desktop/kit";
import { DeskModal } from "@/components/desktop/modal";
import { DeskTabs } from "@/components/desktop/tabs";
import { DK_CARD, DK_CONTROL, DK_PRIMARY, DK_SECONDARY } from "@/components/desktop/styles";
import { HouseAvatar } from "@/components/ui/house-avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { HouseBalanceDto } from "@/api/routes/get-houses";
import { useHouseBalances, useHouseMetrics } from "@/hooks/queries/use-houses";
import { useMe } from "@/hooks/queries/use-me";
import { useWide } from "@/lib/desk-media";
import { formatIdleDays, houseActivity, idleDays, staleDaysFrom } from "@/lib/house-activity";
import { houseGroupId, houseMoney } from "@/lib/house-groups";
import { metricsFromBalances } from "@/lib/house-metrics";
import { formatInt, formatMoney, formatPercent, houseDisplayName, signColor } from "@/lib/format";
import { cn } from "@/lib/utils";
import { HouseMultiSelect } from "../HouseMultiSelect";
import { SaqueLoteModal } from "../SaqueLoteModal";
import { HousePanel } from "./HousePanel";
import { HOUSE_COL_MID, HOUSE_COL_WIDE, HOUSE_COLUMNS, HOUSE_KPI, HOUSE_KPIS, HOUSE_TABLE, HouseKpisSkeleton, HouseListSkeleton, HousePanelSkeleton } from "./HousesSkeleton";
import { NewMovementDialog, type MoveKind } from "./house-dialogs";

type Segment = "all" | "withBalance" | "stopped" | "shortfall";
type Sort = "balance" | "name" | "profit" | "bets" | "idle";

const SORTS: { value: Sort; label: string }[] = [
  { value: "balance", label: "Maior saldo" },
  { value: "name", label: "Nome (A → Z)" },
  { value: "profit", label: "Maior lucro" },
  { value: "bets", label: "Mais apostas" },
  { value: "idle", label: "Parada há mais tempo" },
];

const EMPTY: HouseBalanceDto[] = [];
const casas = (n: number) => `${formatInt(n)} ${n === 1 ? "casa" : "casas"}`;

export function HousesDesktop() {
  const balances = useHouseBalances();
  const metrics = useHouseMetrics();
  const { me } = useMe();
  const wide = useWide();
  const staleDays = staleDaysFrom(me?.staleHouseDays);
  const houses = balances.data ?? EMPTY;

  const [search, setSearch] = useState("");
  const [houseIds, setHouseIds] = useState<number[]>([]);
  const [segment, setSegment] = useState<Segment>("all");
  const [sort, setSort] = useState<Sort>("balance");
  const [openId, setOpenId] = useState<number | null>(null);
  const [move, setMove] = useState<{ house: HouseBalanceDto | null; kind: MoveKind } | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);

  const searched = useMemo(
    () =>
      houses.filter(
        (h) => h.houseName.toLowerCase().includes(search.trim().toLowerCase()) && (!houseIds.length || houseIds.includes(h.houseId)),
      ),
    [houses, search, houseIds],
  );
  const inSegment: Record<Segment, (h: HouseBalanceDto) => boolean> = {
    all: () => true,
    withBalance: (h) => houseMoney(h).available > 0,
    stopped: (h) => houseGroupId(h, staleDays) === "stopped",
    shortfall: (h) => Number(h.realHouseBalance) < 0,
  };
  const rows = searched.filter(inSegment[segment]).sort((a, b) => {
    if (sort === "name") return a.houseName.localeCompare(b.houseName);
    if (sort === "profit") return Number(b.totalBetProfit) - Number(a.totalBetProfit);
    if (sort === "bets") return Number(b.totalBets) - Number(a.totalBets);
    if (sort === "idle") return idleDays(b.lastBetAt) - idleDays(a.lastBetAt);
    return Number(b.realHouseBalance) - Number(a.realHouseBalance);
  });

  // Com casas escolhidas os totais passam a ser os da seleção.
  const scoped = houseIds.length ? houses.filter((h) => houseIds.includes(h.houseId)) : houses;
  const totals = houseIds.length ? metricsFromBalances(scoped) : metrics.data;
  const openStake = scoped.reduce((sum, h) => sum + houseMoney(h).open, 0);
  const openBets = scoped.reduce((sum, h) => sum + Number(h.pendingBets || 0), 0);
  const withBalance = scoped.filter(inSegment.withBalance).length;
  const num = (v: unknown) => Number(v) || 0;
  const profit = num(totals?.consolidatedProfit);
  const negatives = num(totals?.negativeHouses);

  const loading = balances.isPending || metrics.isPending;
  const failed = !loading && (balances.isError || metrics.isError) && houses.length === 0;
  const opened = rows.find((h) => h.houseId === openId) ?? null;
  const panel = opened ?? (wide ? rows[0] ?? null : null);
  const filtered = !!search || houseIds.length > 0 || segment !== "all";

  useEffect(() => {
    if (openId != null && !houses.some((h) => h.houseId === openId)) setOpenId(null);
  }, [houses, openId]);

  const options = useMemo(() => houses.map((h) => ({ id: h.houseId, name: h.houseName })), [houses]);
  const onMove = (house: HouseBalanceDto) => (kind: MoveKind) => setMove({ house, kind });

  return (
    <MainLayout
      title="Casas"
      actions={
        <>
          <label className={cn(DK_CONTROL, "w-[124px] cursor-text focus-within:border-accent hover:bg-transparent xl:w-[180px]")}>
            <MagnifyingGlass size={14} className="shrink-0 text-ink3" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar casa" aria-label="Buscar casa" className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink3" />
          </label>
          <HouseMultiSelect icon={Buildings} label="Casas" allLabel="Todas" align="end" houses={options} selected={houseIds} onChange={setHouseIds} disabled={loading} className={cn(DK_CONTROL, "max-w-[200px]")} />
          <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
            <SelectTrigger aria-label="Ordem" className={cn(DK_CONTROL, "h-[34px] min-h-[34px] w-auto bg-transparent sm:min-h-[34px] sm:text-[13px]")}>
              <SortAscending size={14} className="mr-1.5 hidden text-ink2 xl:block" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {SORTS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <button type="button" disabled={loading} onClick={() => setBulkOpen(true)} aria-label="Saque em lote" title="Saque em lote" className={DK_SECONDARY}>
            <ArrowUpRight size={14} /> <span className="hidden xl:inline">Saque em lote</span>
          </button>
          <button type="button" disabled={loading} onClick={() => setMove({ house: null, kind: "DEPOSIT" })} className={DK_PRIMARY}>
            <Plus size={14} weight="bold" /> Movimentação
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-6">
        {loading ? (
          <HouseKpisSkeleton />
        ) : totals && (
          <div className={HOUSE_KPIS}>
            <div className={HOUSE_KPI}>
              <span className="text-[12px] text-ink3">Saldo total</span>
              <span className="text-[30px] font-semibold leading-none tabular-nums">{formatMoney(num(totals.totalBalance))}</span>
              <span className="text-[12px] text-ink3">em {casas(withBalance)}</span>
            </div>
            <div className={HOUSE_KPI}>
              <span className="text-[12px] text-ink3">Em aberto</span>
              <span className="text-[22px] font-semibold leading-none tabular-nums">{formatMoney(openStake, { cents: "auto" })}</span>
              <span className="text-[12px] text-ink3">{formatInt(openBets)} {openBets === 1 ? "aposta" : "apostas"}</span>
            </div>
            <div className={HOUSE_KPI}>
              <span className="text-[12px] text-ink3">Lucro</span>
              <span className={cn("text-[22px] font-semibold leading-none tabular-nums", signColor(profit))}>{formatMoney(profit, { signed: true })}</span>
              <span className="text-[12px] text-ink3">desde o início</span>
            </div>
            <button
              type="button"
              disabled={!negatives && segment !== "shortfall"}
              aria-pressed={segment === "shortfall"}
              onClick={() => setSegment((s) => (s === "shortfall" ? "all" : "shortfall"))}
              className={cn(HOUSE_KPI, "enabled:hover:bg-surface2/60")}
            >
              <span className="flex items-center gap-1.5 text-[12px] text-ink3">
                {negatives > 0 && <span className="size-1.5 rounded-full bg-warning" />}
                A conferir
              </span>
              <span className="text-[22px] font-semibold leading-none tabular-nums">{casas(negatives)}</span>
              <span className={cn("text-[12px]", negatives > 0 ? "text-warning" : "text-ink3")}>
                {negatives > 0 ? `${formatMoney(num(totals.negativeAmount))} sem lançamento` : "nenhuma casa no vermelho"}
              </span>
            </button>
          </div>
        )}

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <section className={cn(DK_CARD, HOUSE_TABLE, "min-w-0 overflow-hidden")} aria-label="Casas">
            <DeskTabs
              label="Recorte"
              value={segment}
              onChange={setSegment}
              tabs={(
                [
                  ["all", "Todas"],
                  ["withBalance", "Com saldo"],
                  ["stopped", "Paradas"],
                  ["shortfall", "A conferir"],
                ] as const
              ).map(([value, label]) => ({ value, label, count: loading ? undefined : searched.filter(inSegment[value]).length }))}
            />
            <div className={cn(HOUSE_COLUMNS, "h-[34px] border-b border-line text-[12px] text-ink3")}>
              <span className="col-span-2">Casa</span>
              <span>Última aposta</span>
              <span className={cn(HOUSE_COL_WIDE, "text-center")}>Apostas</span>
              <span className={cn(HOUSE_COL_MID, "text-center")}>Em aberto</span>
              <span className={cn(HOUSE_COL_MID, "text-center")}>ROI</span>
              <span className="text-center">Lucro</span>
              <span className="text-right">Saldo</span>
            </div>
            {loading ? (
              <HouseListSkeleton />
            ) : failed ? (
              <DeskError bare onRetry={() => { void balances.refetch(); void metrics.refetch(); }} />
            ) : rows.length === 0 ? (
              <DeskState bare icon={<Buildings size={22} />} title="Nenhuma casa encontrada" description={filtered ? "Nenhuma casa corresponde aos filtros." : "Não há casas cadastradas."} />
            ) : (
              <ul>
                {rows.map((house) => {
                  const { available, open, shortfall } = houseMoney(house);
                  const activity = houseActivity(house.lastBetAt, available, staleDays);
                  const houseProfit = Number(house.totalBetProfit);
                  const bets = Number(house.totalBets);
                  const settled = Number(house.settledBets) > 0;
                  const roi = Number(house.roi ?? 0);
                  const active = panel?.houseId === house.houseId;
                  return (
                    <li key={house.houseId} className="border-t border-line first:border-t-0">
                      <button type="button" aria-current={active || undefined} onClick={() => setOpenId(house.houseId)} className={cn(HOUSE_COLUMNS, "h-[58px] w-full text-left", active ? "bg-soft" : "hover:bg-surface2/60")}>
                        <HouseAvatar name={house.houseName} className="size-[30px] rounded-md text-[11px]" />
                        <span className="min-w-0">
                          <span className="block truncate text-[14px] font-medium">{houseDisplayName(house.houseName)}</span>
                          {shortfall < 0 && <span className="block truncate text-[12px] text-warning">a conferir {formatMoney(shortfall)}</span>}
                        </span>
                        <span className={cn("truncate text-[13px]", activity.kind === "withdraw" ? "text-warning" : "text-ink3")} title={activity.kind === "withdraw" ? "Parada com saldo: considere sacar" : undefined}>
                          {activity.kind === "never" ? "nunca" : formatIdleDays(activity.days)}
                        </span>
                        <span className={cn(HOUSE_COL_WIDE, "truncate text-center text-[13px] tabular-nums", bets === 0 ? "text-ink3" : "text-ink2")}>{formatInt(bets)}</span>
                        <span className={cn(HOUSE_COL_MID, "truncate text-center text-[13px] tabular-nums", open === 0 ? "text-ink3" : "text-ink2")}>{open > 0 ? formatMoney(open) : "–"}</span>
                        <span className={cn(HOUSE_COL_MID, "truncate text-center text-[13px] tabular-nums", settled ? signColor(roi) : "text-ink3")}>
                          {settled ? formatPercent(roi, { signed: true }) : "–"}
                        </span>
                        <span className={cn("truncate text-center text-[13px] tabular-nums", signColor(houseProfit))}>{formatMoney(houseProfit, { signed: true })}</span>
                        <span className={cn("truncate text-right text-[14px] font-semibold tabular-nums", available === 0 && "text-ink3")}>{formatMoney(available)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {wide && !failed && (loading || panel) && (
            <aside className={cn(DK_CARD, "sticky top-6 max-h-[calc(100dvh-48px)] min-w-0 overflow-y-auto")} aria-label="Detalhe da casa">
              {loading || !panel ? <HousePanelSkeleton /> : <HousePanel key={panel.houseId} house={panel} onMove={onMove(panel)} />}
            </aside>
          )}
        </div>
      </div>

      {!wide && opened && (
        <DeskModal open onClose={() => setOpenId(null)} title="Casa" className="max-w-[400px]">
          <div className="max-h-[75dvh] overflow-y-auto">
            <HousePanel key={opened.houseId} house={opened} onMove={onMove(opened)} />
          </div>
        </DeskModal>
      )}
      {move && <NewMovementDialog houses={houses} house={move.house} kind={move.kind} onClose={() => setMove(null)} />}
      <SaqueLoteModal isOpen={bulkOpen} onClose={() => { setBulkOpen(false); void balances.refetch(); void metrics.refetch(); }} houses={houses} />
    </MainLayout>
  );
}
