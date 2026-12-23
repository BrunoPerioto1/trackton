import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Checks } from "@phosphor-icons/react";
import { MainLayout } from "@/components/layout/MainLayout";
import { DK_SECONDARY } from "@/components/desktop/styles";
import { ResultIdEnum } from "@/api/routes/get-bets";
import type { SettlementSuggestion } from "@/api/routes/get-settlement";
import {
  useSettlementActions,
  useSettlementQueue,
  useSettlementReview,
  useSettlementSuggestions,
} from "@/hooks/apostas/use-settlement";
import { ordemNaMao, tally } from "@/lib/settlement-view";
import { formatInt } from "@/lib/format";
import { useSelecao } from "@/components/conferir/selection";
import { ConferirDesktop, type Aba, type Filtro } from "@/components/conferir/desktop/ConferirDesktop";
import { usePullToRefresh } from "@/hooks/use-pull-to-refresh";
import { useMediaQuery } from "@/hooks/use-media-query";
import { usePerformanceColor } from "@/hooks/use-performance-color";
import { PullToRefreshIndicator } from "@/components/ui/pull-to-refresh";
import { useQueryClient } from "@tanstack/react-query";
import { ConferirMobile } from "@/components/conferir/ConferirMobile";
import { useIsMobile } from "@/hooks/use-mobile";
import { useBetActions } from "@/hooks/apostas/use-bet-actions";

const FILTROS: { value: Exclude<Filtro, "todas">; label: string; resultId: ResultIdEnum; sign: number }[] = [
  { value: "ganhou", label: "Ganhou", resultId: ResultIdEnum.WON, sign: 1 },
  { value: "perdeu", label: "Perdeu", resultId: ResultIdEnum.LOST, sign: -1 },
  { value: "anulada", label: "Anulada", resultId: ResultIdEnum.CANCELED, sign: 0 },
];
const doFiltro = (f: Filtro, s: SettlementSuggestion) =>
  f === "todas" || FILTROS.find((o) => o.value === f)?.resultId === s.suggestedResultId;

// A partir daqui o detalhe mora ao lado da lista; abaixo, abre numa janela.
const PAINEL_QUERY = "(min-width: 1024px)";

/**
 * Qual item da aba está aberto no detalhe. Com o painel ao lado sempre há um
 * (o primeiro, se nenhum foi escolhido); sem ele, só o que foi tocado.
 */
function useAberta(ids: readonly number[], painel: boolean) {
  const [id, setId] = useState<number | null>(null);
  const idx = id == null ? -1 : ids.indexOf(id);
  const posicao = idx >= 0 ? idx : painel && ids.length ? 0 : -1;
  const atual = posicao >= 0 ? ids[posicao] : null;
  return {
    atual,
    posicao,
    abrir: setId,
    fechar: () => setId(null),
    prev: posicao > 0 ? () => setId(ids[posicao - 1]) : undefined,
    next: posicao >= 0 && posicao < ids.length - 1 ? () => setId(ids[posicao + 1]) : undefined,
    /** Depois de resolver a atual: a próxima, ou a anterior se era a última. */
    avancar: () => setId(ids[posicao + 1] ?? ids[posicao - 1] ?? null),
  };
}

export default function ConferirPage() {
  const { data: suggestions, isLoading, isError, refetch } = useSettlementSuggestions();
  const { data: fila } = useSettlementQueue();
  const { data: review, isLoading: carregandoMao, isError: erroMao, refetch: recarregarMao } = useSettlementReview(true);
  const { compute, confirm, dismiss, settleManual } = useSettlementActions();
  const color = usePerformanceColor();
  const painel = useMediaQuery(PAINEL_QUERY);
  const isMobile = useIsMobile();
  const qc = useQueryClient();
  const { finalizeOne } = useBetActions();

  const [params, setParams] = useSearchParams();
  const aba: Aba = params.get("aba") === "mao" ? "mao" : "bot";
  const [filtro, setFiltro] = useState<Filtro>("todas");
  // Resolvidas que ainda não saíram da lista: somem na hora, sem esperar o
  // refetch, e voltam se a API recusar.
  const [saindo, setSaindo] = useState<Set<number>>(new Set());
  // Resultado escolhido em "Como terminou?", preso à aposta em que foi escolhido.
  const [escolha, setEscolha] = useState<{ betId: number; resultId: ResultIdEnum } | null>(null);

  // A fila (a mesma do número no menu) já está em cache quando se chega aqui.
  // Se ela diz que não há proposta, não tem o que esperar.
  const carregando = isLoading && !(fila && fila.suggestions === 0);

  const lista = useMemo(() => (suggestions ?? []).filter((s) => !saindo.has(s.betId)), [suggestions, saindo]);
  const naMao = useMemo(() => ordemNaMao((review ?? []).filter((b) => !saindo.has(b.betId))), [review, saindo]);
  const nMao = review ? naMao.length : fila?.undecided ?? 0;
  const conta = tally(lista);
  const contaDe = { ganhou: conta.ganhas, perdeu: conta.perdidas, anulada: conta.anuladas };
  // Filtro que ficou vazio (confirmou a última anulada) volta pra "Todas".
  const filtroAtivo: Filtro = filtro !== "todas" && !contaDe[filtro] ? "todas" : filtro;
  const filtrada = useMemo(() => lista.filter((s) => doFiltro(filtroAtivo, s)), [lista, filtroAtivo]);
  const ganhas = lista.filter((s) => s.suggestedResultId === ResultIdEnum.WON).map((s) => s.betId);
  const vazioTotal = !carregando && !carregandoMao && !lista.length && !naMao.length && !compute.isPending;

  // Some do `saindo` o que a API já tirou das listas.
  useEffect(() => {
    const vivos = new Set([...(suggestions ?? []), ...(review ?? [])].map((s) => s.betId));
    setSaindo((prev) => {
      const next = new Set([...prev].filter((id) => vivos.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [suggestions, review]);

  const idsBot = useMemo(() => filtrada.map((s) => s.betId), [filtrada]);
  const idsMao = useMemo(() => naMao.map((b) => b.betId), [naMao]);
  const sel = useSelecao(aba === "bot" ? idsBot : idsMao);
  const n = sel.selected.size;

  const bot = useAberta(idsBot, painel);
  const mao = useAberta(idsMao, painel);
  const nav = aba === "bot" ? bot : mao;
  const abertaMao = mao.atual == null ? null : naMao[mao.posicao];
  const escolhaMao = escolha && escolha.betId === abertaMao?.betId ? escolha.resultId : null;

  const trocarAba = (a: Aba) => {
    sel.sair();
    setParams(a === "mao" ? { aba: "mao" } : {}, { replace: true });
  };

  const ocupado = confirm.isPending || compute.isPending;
  const pull = usePullToRefresh(
    () => compute.mutateAsync().catch(() => undefined),
    !(!painel && nav.atual != null) && !ocupado && !(isMobile ? sel.selecting : n),
  );

  const esconder = (betIds: number[]) => setSaindo((prev) => new Set([...prev, ...betIds]));
  const mostrar = (betIds: number[]) => setSaindo((prev) => new Set([...prev].filter((id) => !betIds.includes(id))));
  const confirmar = (betIds: number[]) => {
    esconder(betIds);
    confirm.mutate(betIds, { onError: () => mostrar(betIds) });
    sel.sair();
  };
  const recusar = (betIds: number[], title?: string) => {
    dismiss(betIds, title);
    sel.sair();
  };
  const liquidar = (betIds: number[], resultId: ResultIdEnum) => {
    esconder(betIds);
    settleManual.mutate({ betIds, resultId }, { onError: () => mostrar(betIds) });
    sel.sair();
  };

  // Liquidar à mão pelo celular (aba Na mão e "Corrigir à mão" da proposta):
  // cashout precisa do valor, que só a finalização de uma aposta aceita.
  const finalizar = (id: number, resultId: ResultIdEnum, cashoutValue?: number) => {
    if (cashoutValue == null) return liquidar([id], resultId);
    esconder([id]);
    void finalizeOne(id, resultId, cashoutValue).then((ok) => {
      // Falhou: a aposta volta pra lista, como no confirmar e no liquidar.
      if (!ok) mostrar([id]);
      void qc.invalidateQueries({ queryKey: ["settlement"] });
    });
  };

  // ↑ ↓ andam pela lista com o painel aberto ao lado.
  useEffect(() => {
    if (!painel || n > 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest("input, textarea, select, [contenteditable=true], [role=dialog]")) return;
      const ir = e.key === "ArrowDown" ? nav.next : e.key === "ArrowUp" ? nav.prev : undefined;
      if (!ir) return;
      e.preventDefault();
      ir();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [painel, n, nav]);

  useEffect(() => {
    if (!painel || nav.atual == null) return;
    document.querySelector(`[data-bet="${nav.atual}"]`)?.scrollIntoView({ block: "nearest" });
  }, [painel, nav.atual]);

  // Resolver a aberta já abre a próxima; no lote a seleção se esvazia sozinha.
  const resolver = (betIds: number[]) => {
    if (n === 0 && betIds[0] === nav.atual) nav.avancar();
  };

  return (
    <MainLayout
      title="Conferência"
      actions={
        !isMobile &&
        aba === "bot" &&
        ganhas.length > 0 && (
          <button type="button" disabled={ocupado} onClick={() => confirmar(ganhas)} className={DK_SECONDARY}>
            <Checks size={14} style={{ color: color(1) }} />
            {ganhas.length === 1 ? "Confirmar a ganha" : `Confirmar as ${formatInt(ganhas.length)} ganhas`}
          </button>
        )
      }
      // Celular: a Conferência é aba, a barra de baixo fica (some só na
      // seleção, que tem a barra de ações própria). O topo mora no ConferirMobile.
      hideBottomNav={sel.selecting}
      mobileFullBleed
    >
      <PullToRefreshIndicator distance={pull.distance} refreshing={pull.refreshing} />

      {isMobile ? (
        <ConferirMobile
          aba={aba}
          onAba={trocarAba}
          lista={lista}
          filtrada={filtrada}
          filtro={filtroAtivo}
          onFiltro={setFiltro}
          contaDe={contaDe}
          naMao={naMao}
          nMao={nMao}
          carregando={carregando}
          carregandoMao={carregandoMao}
          buscando={compute.isPending}
          fila={fila}
          vazioTotal={vazioTotal}
          ocupado={ocupado}
          sel={sel}
          confirmar={confirmar}
          recusar={recusar}
          finalizar={finalizar}
        />
      ) : (
        <ConferirDesktop
          aba={aba}
          onAba={trocarAba}
          all={lista}
          filtered={filtrada}
          filtro={filtroAtivo}
          onFiltro={setFiltro}
          count={contaDe}
          manual={naMao}
          manualCount={nMao}
          loading={aba === "bot" ? carregando : carregandoMao}
          searching={compute.isPending}
          error={aba === "bot" ? isError : erroMao}
          onRetry={() => void (aba === "bot" ? refetch() : recarregarMao())}
          empty={vazioTotal && !isError && !erroMao}
          wide={painel}
          selected={sel.selected}
          onToggle={sel.marcar}
          onSelectAll={sel.toggleTodas}
          onClear={sel.sair}
          openId={nav.atual}
          onOpen={(id) => (sel.ancorar(id), nav.abrir(id))}
          onClose={nav.fechar}
          nav={{ position: nav.posicao + 1, total: aba === "bot" ? filtrada.length : naMao.length, onPrev: nav.prev, onNext: nav.next }}
          choice={escolhaMao}
          onChoice={(betId, resultId) => setEscolha({ betId, resultId })}
          busy={ocupado}
          settling={settleManual.isPending}
          onConfirm={(ids) => (resolver(ids), confirmar(ids))}
          onReject={(ids, title) => (resolver(ids), recusar(ids, title))}
          onSettle={(ids, resultId) => (resolver(ids), liquidar(ids, resultId))}
        />
      )}
    </MainLayout>
  );
}
