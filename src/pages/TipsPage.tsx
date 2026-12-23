import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueries } from "@tanstack/react-query";
import { CheckCircle, MagnifyingGlass, PaperPlaneTilt, SlidersHorizontal } from "@phosphor-icons/react";
import { MainLayout } from "@/components/layout/MainLayout";
import { TipCardMobileItem, type TipPlanilharInitial } from "@/components/tips/TipCardMobileItem";
import { TipPlanilharSheet } from "@/components/tips/TipPlanilharSheet";
import { TipsDesktop } from "@/components/tips/desktop/TipsDesktop";
import { TipsHeader, type TipOrder } from "@/components/tips/desktop/TipsHeader";
import { blocksByArrival, blocksByStart, type TipBlock } from "@/components/tips/desktop/tip-blocks";
import { TipFilterSheet, applyTipFilters, countTipFilters, DEFAULT_TIP_FILTERS, type TipFilters } from "@/components/tips/TipFilterSheets";
import { CountChip, MobileTopBar, SearchTopBar, SelectionTopBar, UnderlineTabs } from "@/components/layout/MobileHeader";
import { Button } from "@/components/ui/button";
import { groupPendingTips } from "@/lib/tip-schedule";
import { TipsBulkActionBar } from "@/components/tips/TipsBulkActionBar";
import { TipBatchReview } from "@/components/tips/TipBatchReview";
import { PullToRefreshIndicator } from "@/components/ui/pull-to-refresh";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { pendingAccounts, planOneAccount } from "@/lib/tip-accounts";
import { actionToast } from "@/lib/action-toast";
import { formatInt, formatMoney } from "@/lib/format";
import { useTips } from "@/hooks/queries/use-tips";
import { useDebouncedValue, useTipPageActions, useTipSelection } from "@/hooks/tips/use-tips-page";
import { useHouses } from "@/hooks/queries/use-houses";
import { useIsMobile } from "@/hooks/use-mobile";
import { useProGate } from "@/hooks/queries/use-plan";
import { usePullToRefresh } from "@/hooks/use-pull-to-refresh";
import { getTips, type TipItem, type TipStatus } from "@/api/routes/get-tips";

const tabs: { value: TipStatus; label: string; description: string; countKey: "pending" | "planilhadas" | "caidas" }[] = [
  { value: "pending", label: "Pendentes", description: "Esperando planilhar ou marcar que caiu", countKey: "pending" },
  { value: "planilhada", label: "Planilhadas", description: "Viraram aposta", countKey: "planilhadas" },
  // "Caiu" = a odd saiu e a tip não foi apostada — não é aposta perdida.
  { value: "caiu", label: "Caíram", description: "Odd saiu antes de apostar", countKey: "caidas" },
];

const emptyByTab: Record<TipStatus, { title: string; description: string }> = {
  pending: {
    title: "Fila limpa",
    // A fila é das últimas 48h de propósito: tip que ninguém encostou em dois
    // dias é jogo que já aconteceu. Sem isso, mexer na % do filtro trazia o
    // histórico inteiro de volta pra fila.
    description:
      "Nada esperando você nas últimas 48h. Avisamos aqui quando o canal mandar a próxima tip.",
  },
  planilhada: {
    title: "Nenhuma planilhada",
    description: "As tips que virarem aposta aparecem aqui, com resultado e lucro em Apostas.",
  },
  caiu: {
    title: "Nenhuma marcada como caiu",
    description: "Tips que você descartar ficam guardadas aqui, e dá para devolver para a fila.",
  },
};

const dismissTitle = (tip: TipItem) =>
  pendingAccounts(tip).length ? "Aposta fechada com as contas já planilhadas" : "Tip marcada como caiu";

// Tip sem aposta só fica na fila por 48h (mesma janela da API).
const QUEUE_WINDOW_MS = 48 * 60 * 60 * 1000;

export default function TipsPage() {
  const [tab, setTab] = useState<TipStatus>("pending");
  const isMobile = useIsMobile();
  const [planilhando, setPlanilhando] = useState<TipItem | null>(null);
  // Stake/odd do "Odd mudou?", que o sheet de planilhar abre usando.
  const [planilharInitial, setPlanilharInitial] = useState<TipPlanilharInitial | undefined>();
  // Planilhar tip é do Pro: no Grátis o sheet nem abre (o backend barraria).
  const proGate = useProGate();
  const openPlanilhar = (tip: TipItem, initial?: TipPlanilharInitial) => {
    if (!proGate("tipsPlanilhar", "Planilhar tips")) return;
    setPlanilharInitial(initial);
    setPlanilhando(tip);
  };

  // Filtro de casas: mesma multi-seleção de Apostas. A casa da tip vem como
  // texto do canal, então quem casa nome com casa cadastrada é o backend —
  // aqui só viajam os ids.
  const houses = useHouses();
  const [houseIds, setHouseIds] = useState<number[]>([]);
  // Celular: horário, % mínima e ordem rodam na lista carregada; a casa vai
  // pro servidor (mesmo houseIds do desktop).
  const [mobileFilters, setMobileFilters] = useState<Omit<TipFilters, "houseIds">>(DEFAULT_TIP_FILTERS);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const navigate = useNavigate();

  // Mesmo debounce da busca de Apostas (250 ms): sem ele cada tecla vira uma
  // pagina nova no infinite query.
  const [busca, setBusca] = useState("");
  const buscaDebounced = useDebouncedValue(busca, 250);
  const buscaRef = useRef<HTMLInputElement>(null!);

  const {
    tips: tipsDoServidor,
    summary,
    total,
    isPending,
    isError,
    refetch,
  } = useTips(tab, buscaDebounced || undefined, houseIds);

  // Relógio da fila: "começa em 40 min" e a troca de bloco (dá tempo → já
  // começou) acompanham o tempo sem precisar recarregar.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  // Pendentes por horário do jogo; as outras abas seguem por chegada. A
  // lista achatada vira a ordem de tudo (primeira selecionada, shift+clique).
  // Filtro "Início" (a iniciar / sem horário / iniciados): só faz sentido na
  // fila pendente, que é a agrupada pelo relógio. Vazio = todos os blocos.
  const [inicio, setInicio] = useState<string[]>([]);
  const inicioAtivo = tab === "pending" && inicio.length > 0;
  const todosGrupos = useMemo(
    () => (tab === "pending" ? groupPendingTips(tipsDoServidor, now) : null),
    [tab, tipsDoServidor, now],
  );
  const grupos = useMemo(
    () => (todosGrupos && inicio.length > 0 ? todosGrupos.filter((g) => inicio.includes(g.id)) : todosGrupos),
    [todosGrupos, inicio],
  );
  // Contagem de cada bloco antes do filtro: é o que as opções de Início mostram.
  const contagemInicio = Object.fromEntries((todosGrupos ?? []).map((g) => [g.id, g.tips.length]));
  // Desktop: "Começa antes" mantém a ordem dos blocos, que já é a do relógio do
  // jogo; "Mais recentes" é a lista única por envio. (O celular tem a sua, nos
  // filtros da folha.)
  const [ordem, setOrdem] = useState<TipOrder>("inicio");
  const tips = useMemo(() => {
    if (!grupos) return tipsDoServidor;
    const lista = grupos.flatMap((g) => g.tips);
    return ordem === "inicio"
      ? lista
      : lista.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [grupos, tipsDoServidor, ordem]);

  const [batchReview, setBatchReview] = useState<TipItem[] | null>(null);
  const canSelect = tab !== "planilhada";
  // Mobile: "Selecionar" no header liga o modo mesmo sem nada marcado (o
  // toque longo continua funcionando e liga marcando a tip tocada).
  const [selectMode, setSelectMode] = useState(false);
  const mobileTips = useMemo(
    () => applyTipFilters(tipsDoServidor, { ...mobileFilters, horario: tab === "pending" ? mobileFilters.horario : "all" }, now),
    [tipsDoServidor, mobileFilters, tab, now],
  );
  const listTips = isMobile ? mobileTips : tips;
  const selection = useTipSelection(listTips, [tab, buscaDebounced, houseIds.join(","), inicio.join(","), JSON.stringify(mobileFilters)].join("|"));
  const { checkedIds, setCheckedIds, checkedTips, allChecked } = selection;
  const toggleChecked = selection.toggle;
  const clearSelection = selection.clear;
  // Trocar aba/filtro também fecha a revisão do lote.
  useEffect(() => setBatchReview(null), [tab, buscaDebounced, houseIds, inicio]);
  useEffect(() => setSelectMode(false), [tab]);
  const selectionMode = canSelect && (selectMode || checkedTips.length > 0);
  const exitSelection = () => {
    setSelectMode(false);
    clearSelection();
  };

  const { dismiss, undismiss, unplan, runBatch: runBatchWith, run, doPlanilhar, dismissWithUndo } = useTipPageActions({
    onStart: () => setPlanilhando(null),
  });
  // Despanilhar apaga a aposta: confirma antes. A tip fica guardada ao fechar
  // pra o texto não mudar no meio da animação.
  const [unplanTarget, setUnplanTarget] = useState<TipItem | null>(null);
  const [unplanOpen, setUnplanOpen] = useState(false);
  const askUnplan = (tip: TipItem) => {
    setUnplanTarget(tip);
    setUnplanOpen(true);
  };
  const unplanExpired = !!unplanTarget && now.getTime() - new Date(unplanTarget.createdAt).getTime() > QUEUE_WINDOW_MS;
  // Uma das contas que faltam, direto do card. Mesma trava do Pro do Planilhar.
  const planAccount = (tip: TipItem, accountId: number) => {
    if (!proGate("tipsPlanilhar", "Planilhar tips")) return;
    doPlanilhar(tip.id, { ...(tip.odd !== null ? { odd: tip.odd } : {}), ...planOneAccount(pendingAccounts(tip), accountId) });
  };
  const runBatch = (action: "planilhar" | "dismiss" | "undismiss", items = checkedTips) =>
    runBatchWith(action, items, () => {
      setBatchReview(null);
      exitSelection();
    });

  // Jogo que já começou quase sempre é tip perdida: um clique limpa o bloco.
  // Não mexe em saldo nem cria aposta, e a aba Caíram devolve qualquer uma.
  const marcarComecadas = (items: TipItem[]) => (
    <button
      type="button"
      onClick={() => runBatch("dismiss", items)}
      className="press rounded-md border border-line px-2 py-1 text-[12px] text-ink2 hover:text-foreground"
    >
      Marcar {items.length === 1 ? "como caiu" : `as ${items.length} como caiu`}
    </button>
  );

  // Blocos do desktop. Por envio, só "Iniciados" sozinho no filtro mantém o
  // cabeçalho com a ação em lote das já começadas.
  const soIniciados = grupos?.length === 1 && grupos[0].id === "started" && inicioAtivo;
  const blocos: TipBlock[] =
    grupos && ordem === "inicio"
      ? blocksByStart(grupos, now)
      : soIniciados
        ? [{ key: "started", label: grupos![0].label, started: true, tips }]
        : blocksByArrival(tips);
  const temFiltro = !!buscaDebounced || houseIds.length > 0 || inicioAtivo;
  const vazio = temFiltro
    ? {
        title: "Nada encontrado",
        description: buscaDebounced
          ? `Nenhuma tip com "${buscaDebounced}" nesta aba.`
          : houseIds.length > 0
            ? "Nenhuma tip das casas selecionadas nesta aba."
            : "Nenhuma tip no horário de início selecionado.",
      }
    : emptyByTab[tab];

  // Recarregar é puxar a lista pra baixo, como no resto do app — não sobra
  // botão de reload competindo com o "..." na largura do header.
  const pull = usePullToRefresh(() => refetch(), isMobile);

  // Busca no celular olha as três abas de uma vez: os chips dizem quantas
  // achou em cada uma e trocam o resultado.
  const searchCounts = useQueries({
    queries: tabs.map((t) => ({
      queryKey: ["tips", "search-count", t.value, buscaDebounced, houseIds.join(",")],
      queryFn: () => getTips({ status: t.value, q: buscaDebounced, houseIds, page: 1, perPage: 1 }),
      enabled: isMobile && searching && !!buscaDebounced,
      staleTime: 30_000,
    })),
  });
  const closeSearch = () => {
    setSearching(false);
    setBusca("");
  };
  const mobileSubtitle = !summary
    ? undefined
    : tab === "pending"
      ? `${formatInt(summary.pending)} ${summary.pending === 1 ? "pendente" : "pendentes"}${summary.pendingStake > 0 ? ` · stake sugerida ${formatMoney(summary.pendingStake, { cents: false })}` : ""}`
      : tab === "planilhada"
        ? `${formatInt(summary.planilhadas)} ${summary.planilhadas === 1 ? "planilhada" : "planilhadas"}`
        : `${formatInt(summary.caidas)} ${summary.caidas === 1 ? "caiu" : "caíram"}`;
  const activeMobileFilters = countTipFilters({ ...mobileFilters, houseIds });

  return (
    <MainLayout
      title="Tips"
      hideBottomNav={selectionMode}
      actions={
        isMobile ? undefined : (
          <TipsHeader
            search={busca}
            onSearch={setBusca}
            houses={houses}
            houseIds={houseIds}
            onHouses={setHouseIds}
            pending={tab === "pending"}
            start={inicio}
            startCounts={contagemInicio}
            onStart={setInicio}
            order={ordem}
            onOrder={setOrdem}
          />
        )
      }
      // Celular: o topo (título, abas, busca, seleção) mora no corpo.
      mobileFullBleed
    >
      <PullToRefreshIndicator distance={pull.distance} refreshing={pull.refreshing} />

      {/* Celular: topo próprio. Seleção troca o topo inteiro; a lupa vira
          a barra de busca no lugar do título e das abas. */}
      {/* Seleção fica fixa por cima do topo, que segue no lugar (sem pulo na lista). */}
      {selectionMode && (
        <SelectionTopBar
          count={checkedTips.length}
          total={listTips.length}
          onClose={exitSelection}
          onToggleAll={() => setCheckedIds(allChecked ? new Set() : new Set(listTips.map((tip) => tip.id)))}
        />
      )}
      {searching ? (
        <SearchTopBar
          value={busca}
          onChange={setBusca}
          onCancel={closeSearch}
          inputRef={buscaRef}
          placeholder="Buscar tips"
        >
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]">
            {tabs.map((t, i) => (
              <CountChip
                key={t.value}
                active={tab === t.value}
                label={t.label}
                count={buscaDebounced ? searchCounts[i].data?.total : undefined}
                onClick={() => setTab(t.value)}
              />
            ))}
          </div>
        </SearchTopBar>
      ) : (
        <MobileTopBar
          title="Tips"
          // Espaço guardado enquanto a contagem da aba carrega: sem ele o topo
          // encolhia e a lista pulava ao trocar de aba.
          subtitle={mobileSubtitle ?? "\u00a0"}
          actions={
            <Button
              variant="icon"
              aria-label="Buscar tips"
              onClick={() => {
                setSearching(true);
                // Foco dentro do toque: senão o iOS não abre o teclado.
                requestAnimationFrame(() => buscaRef.current?.focus());
              }}
            >
              <MagnifyingGlass />
            </Button>
          }
        >
          <UnderlineTabs
            tabs={tabs}
            value={tab}
            onChange={setTab}
            trailing={
              <Button variant="icon" aria-label="Filtrar tips" onClick={() => setFilterSheetOpen(true)} className="relative h-10 w-10">
                <SlidersHorizontal />
                {activeMobileFilters > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent-text" aria-hidden="true" />}
              </Button>
            }
          />
        </MobileTopBar>
      )}
      <div className="h-4 sm:hidden" aria-hidden="true" />

      {!isMobile ? (
        <TipsDesktop
          tab={tab}
          onTabChange={setTab}
          summary={summary}
          tips={tips}
          blocks={blocos}
          now={now}
          isPending={isPending}
          isError={isError}
          onRetry={() => void refetch()}
          empty={vazio}
          checkedTips={checkedTips}
          checkedIds={checkedIds}
          onToggle={canSelect ? toggleChecked : undefined}
          onToggleBlock={(bloco) =>
            setCheckedIds((atual) => {
              const next = new Set(atual);
              const todas = bloco.every((t) => next.has(t.id));
              for (const t of bloco) {
                if (todas) next.delete(t.id);
                else next.add(t.id);
              }
              return next;
            })
          }
          onAnchor={selection.setAnchor}
          onClear={clearSelection}
          onBatchPlanilhar={(revisado) => {
            if (!proGate("tipsPlanilhar", "Planilhar tips")) return;
            if (revisado) runBatch("planilhar");
            else setBatchReview([...checkedTips]);
          }}
          onBatch={(action) => runBatch(action)}
          blockAction={(bloco) => (bloco.started ? marcarComecadas(bloco.tips) : null)}
          canPlanilhar={() => proGate("tipsPlanilhar", "Planilhar tips")}
          onPlanilhar={(tip, overrides) => doPlanilhar(tip.id, overrides)}
          onDismiss={(tip) => run(dismiss, tip.id, dismissTitle(tip))}
          onUndismiss={(tip) => run(undismiss, tip.id, "Tip devolvida para a fila")}
          onUnplan={askUnplan}
        />
      ) : isPending ? (
        <div className="space-y-3 px-4" role="status" aria-label="Carregando tips">
          {[0, 1, 2].map((i) => (
            <TipCardSkeleton key={i} actions={tab === "pending"} delay={i * 90} />
          ))}
        </div>
      ) : listTips.length === 0 ? (
        searching && !buscaDebounced ? (
          <p className="px-5 pt-6 text-center text-[15px] text-zinc-500">Busca por jogo, time, mercado ou casa</p>
        ) : (
          <EmptyState
            icon={tab === "pending" ? <CheckCircle size={32} /> : <PaperPlaneTilt size={32} />}
            {...(temFiltro || countTipFilters({ ...mobileFilters, houseIds: [] }) > 0 ? { ...vazio, title: "Nada encontrado" } : emptyByTab[tab])}
          />
        )
      ) : (
        <div className="space-y-3 px-4">
          {/* Horário, % e ordem rodam só na página que veio do servidor. */}
          {total > tipsDoServidor.length && countTipFilters({ ...mobileFilters, horario: tab === "pending" ? mobileFilters.horario : "all", houseIds: [] }) > 0 && (
            <p className="px-1 text-sm text-zinc-500">
              Filtro aplicado às {formatInt(tipsDoServidor.length)} tips mais recentes de {formatInt(total)}.
            </p>
          )}
          {listTips.map((tip, index) => (
            <TipCardMobileItem
              key={tip.id}
              index={index}
              tip={tip}
              now={now}
              canSelect={canSelect}
              selectionMode={selectionMode}
              checked={checkedIds.has(tip.id)}
              onToggle={() => toggleChecked(tip.id)}
              onPlanilhar={(initial) => openPlanilhar(tip, initial)}
              onDismiss={() => dismissWithUndo(tip)}
              onUndismiss={() => run(undismiss, tip.id, "Tip devolvida para a fila")}
              onUnplan={() => askUnplan(tip)}
              onPlanAccount={(accountId) => planAccount(tip, accountId)}
              onOpenBet={tip.betId ? () => navigate(`/bets?aposta=${tip.betId}`) : undefined}
            />
          ))}
          {searching && buscaDebounced && (
            <p className="pt-3 text-center text-sm text-zinc-600">Busca por jogo, time, mercado ou casa</p>
          )}
        </div>
      )}

      {/* Mesma barra flutuante da tela de Apostas (BulkActionBar): o espaçador
          evita que ela cubra o último item da fila. */}
      {/* No desktop a barra mora dentro do card da fila. */}
      {isMobile && (
        <>
          {checkedTips.length > 0 && <div className="h-32" aria-hidden="true" />}
          <TipsBulkActionBar
            count={checkedTips.length}
            stakeTotal={checkedTips.reduce((sum, tip) => sum + (tip.recommendedStake ?? 0), 0)}
            loading={false}
            variant={tab === "pending" ? "pending" : "caiu"}
            onPlanilhar={() => proGate("tipsPlanilhar", "Planilhar tips") && setBatchReview([...checkedTips])}
            onDismiss={() => runBatch("dismiss")}
            onUndismiss={() => runBatch("undismiss")}
            onCancel={clearSelection}
          />
        </>
      )}

      <TipBatchReview
        tips={batchReview}
        isMobile={isMobile}
        onOpenChange={(open) => !open && setBatchReview(null)}
        onConfirm={(items) => runBatch("planilhar", items)}
      />

      <ConfirmDialog
        open={unplanOpen}
        onOpenChange={setUnplanOpen}
        title="Despanilhar a tip?"
        description={
          unplanExpired
            ? "A aposta é apagada de Apostas. Como a tip tem mais de 48h, ela não volta para Pendentes."
            : "A aposta é apagada de Apostas e a tip volta para Pendentes."
        }
        confirmLabel="Despanilhar"
        destructive
        onConfirm={() => {
          setUnplanOpen(false);
          if (unplanTarget) run(unplan, unplanTarget.id, unplanExpired ? "Aposta apagada" : "Tip de volta em Pendentes");
        }}
      />

      <TipFilterSheet
        open={filterSheetOpen}
        onOpenChange={setFilterSheetOpen}
        value={{ ...mobileFilters, houseIds }}
        onApply={({ houseIds: ids, ...rest }) => {
          setMobileFilters(rest);
          setHouseIds(ids);
        }}
        houses={houses}
        tips={tipsDoServidor}
        total={total}
        pending={tab === "pending"}
      />

      {/* key remonta o sheet a cada tip: os campos são inicializados no
          useState a partir dela, então sem isso a segunda abriria com os
          valores da primeira. */}
      {planilhando && isMobile && (
        <TipPlanilharSheet
          key={planilhando.id}
          tip={planilhando}
          initial={planilharInitial}
          open
          onOpenChange={(o) => !o && setPlanilhando(null)}
          onConfirm={(overrides) => doPlanilhar(planilhando.id, overrides)}
          onDismiss={() => dismissWithUndo(planilhando)}
          busy={false}
        />
      )}
    </MainLayout>
  );
}

/** Mesma geometria do TipCard no celular: casa e hora, jogo, mercado, odd e os botões. */
function TipCardSkeleton({ actions, delay }: { actions: boolean; delay: number }) {
  return (
    <div className="space-y-4 rounded-2xl bg-card p-5">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <Skeleton className="h-4 w-32" delay={delay} />
          <Skeleton className="mt-2.5 h-5 w-48" delay={delay + 30} />
          <Skeleton className="mt-2.5 h-4 w-36" delay={delay + 60} />
        </div>
        <div className="flex flex-col items-end">
          <Skeleton className="h-8 w-16" delay={delay} />
          <Skeleton className="mt-2 h-3 w-10" delay={delay + 30} />
        </div>
      </div>
      {actions ? (
        <div className="flex gap-3">
          <Skeleton className="h-14 flex-1 rounded-xl" delay={delay + 90} />
          <Skeleton className="h-14 w-16 rounded-xl" delay={delay + 90} />
        </div>
      ) : (
        <div className="border-t border-foreground/[0.08] pt-4">
          <Skeleton className="h-5 w-40" delay={delay + 90} />
        </div>
      )}
    </div>
  );
}
