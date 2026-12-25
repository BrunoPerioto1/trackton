import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Checks, X } from "@phosphor-icons/react";
import { DeskError, DeskState } from "@/components/desktop/kit";
import { DeskModal } from "@/components/desktop/modal";
import { DeskTabs } from "@/components/desktop/tabs";
import { DK_CARD, DK_PRIMARY, DK_SECONDARY } from "@/components/desktop/styles";
import { SelectCheckButton } from "@/components/ui/select-check";
import { usePerformanceColor } from "@/hooks/use-performance-color";
import { ResultIdEnum } from "@/api/routes/result-id";
import type { SettlementReviewItem, SettlementSuggestion } from "@/api/routes/get-settlement";
import { lucroSugerido } from "@/lib/settlement-view";
import { formatInt, formatMoney } from "@/lib/format";
import { marketText } from "@/lib/bet-legs";
import { cn } from "@/lib/utils";
import { oddLabel } from "@/components/apostas/desktop/bet-display";
import { ManualDetailDesktop, SelectionDetail, SuggestionDetailDesktop, type NavProps } from "./ConferirDetail";
import { ManualList, SuggestionList } from "./ConferirList";
import { CONFERIR_GRID, ConferirDetailSkeleton, ConferirListSkeleton } from "./ConferirDesktopSkeleton";
import { scoreLine, VERDICT, verdictOf } from "./conferir-display";

export type Aba = "bot" | "mao";
export type Filtro = "todas" | "ganhou" | "perdeu" | "anulada";

const FILTERS: { value: Exclude<Filtro, "todas">; label: string; sign: number }[] = [
  { value: "ganhou", label: "Ganhas", sign: 1 },
  { value: "perdeu", label: "Perdidas", sign: -1 },
  { value: "anulada", label: "Anuladas", sign: 0 },
];

export function ConferirDesktop({
  aba,
  onAba,
  all,
  filtered,
  filtro,
  onFiltro,
  count,
  manual,
  manualCount,
  loading,
  searching,
  error,
  onRetry,
  empty,
  wide,
  selected,
  onToggle,
  onSelectAll,
  onClear,
  openId,
  onOpen,
  onClose,
  nav,
  choice,
  onChoice,
  busy,
  settling,
  onConfirm,
  onReject,
  onSettle,
}: {
  aba: Aba;
  onAba: (aba: Aba) => void;
  all: SettlementSuggestion[];
  filtered: SettlementSuggestion[];
  filtro: Filtro;
  onFiltro: (f: Filtro) => void;
  count: Record<Exclude<Filtro, "todas">, number>;
  manual: SettlementReviewItem[];
  manualCount: number;
  loading: boolean;
  searching: boolean;
  error: boolean;
  onRetry: () => void;
  /** Nada nas duas abas. */
  empty: boolean;
  wide: boolean;
  selected: Set<number>;
  onToggle: (betId: number, shiftKey: boolean) => void;
  onSelectAll: () => void;
  onClear: () => void;
  openId: number | null;
  onOpen: (betId: number) => void;
  onClose: () => void;
  nav: NavProps;
  choice: ResultIdEnum | null;
  onChoice: (betId: number, resultId: ResultIdEnum) => void;
  busy: boolean;
  settling: boolean;
  /** `ids` e, quando é a aberta, o avanço pra próxima já fica por conta de quem chama. */
  onConfirm: (ids: number[]) => void;
  onReject: (ids: number[], title?: string) => void;
  onSettle: (ids: number[], resultId: ResultIdEnum) => void;
}) {
  const color = usePerformanceColor();

  if (empty) {
    return (
      <DeskState
        icon={<Checks size={22} />}
        title="Tudo conferido"
        description="Quando um jogo acabar, a proposta do bot aparece aqui. O que ele não conseguir resolver também."
        action={
          <Link to={`/bets?status=${ResultIdEnum.PENDING}&period=tudo`} className={DK_SECONDARY}>
            Ver apostas em aberto <ArrowRight size={14} />
          </Link>
        }
      />
    );
  }

  const ids = aba === "bot" ? filtered.map((s) => s.betId) : manual.map((b) => b.betId);
  const n = selected.size;
  const opened = aba === "bot" ? filtered.find((s) => s.betId === openId) : undefined;
  const openedManual = aba === "mao" ? manual.find((b) => b.betId === openId) : undefined;
  const total = all.reduce((sum, s) => sum + lucroSugerido(s), 0);
  const selection = { openId, onOpen, checked: selected, onToggle };
  const failed = error && ids.length === 0;

  let detail: ReactNode = null;
  if (n > 0 && aba === "bot") {
    const chosen = filtered.filter((s) => selected.has(s.betId));
    const profit = chosen.reduce((sum, s) => sum + lucroSugerido(s), 0);
    detail = (
      <SelectionDetail
        title={`${formatInt(n)} selecionada${n === 1 ? "" : "s"}`}
        total={{ label: `Lucro se confirmar ${n === 1 ? "essa" : `as ${n}`}`, value: formatMoney(profit, { signed: true }), tone: profit ? color(profit) : undefined }}
        rows={chosen.map((s) => {
          const sign = verdictOf(s).sign;
          return { id: s.betId, title: marketText(s), subtitle: scoreLine(s), value: formatMoney(lucroSugerido(s), { signed: sign !== 0 }), tone: sign ? color(sign) : undefined };
        })}
        onClear={onClear}
        actions={
          <>
            <button type="button" disabled={busy} onClick={() => onReject([...selected])} className={cn(DK_SECONDARY, "h-10")}>
              <X size={14} /> Recusar {n}
            </button>
            <button type="button" disabled={busy} onClick={() => onConfirm([...selected])} className={cn(DK_PRIMARY, "h-10")}>
              <Check size={14} weight="bold" /> Confirmar {n}
            </button>
          </>
        }
      />
    );
  } else if (n > 0) {
    const chosen = manual.filter((b) => selected.has(b.betId));
    const stake = chosen.reduce((sum, b) => sum + Number(b.stake), 0);
    detail = (
      <SelectionDetail
        title={`${formatInt(n)} selecionada${n === 1 ? "" : "s"}`}
        total={{ label: "Valor apostado", value: formatMoney(stake) }}
        rows={chosen.map((b) => ({ id: b.betId, title: marketText(b), subtitle: `${b.game} · odd ${oddLabel(Number(b.odd))}`, value: formatMoney(Number(b.stake), { cents: "auto" }) }))}
        onClear={onClear}
        actions={([ResultIdEnum.CANCELED, ResultIdEnum.LOST, ResultIdEnum.WON] as const).map((resultId) => (
          <button
            key={resultId}
            type="button"
            disabled={settling}
            onClick={() => onSettle([...selected], resultId)}
            className={cn(DK_SECONDARY, "h-10")}
            style={VERDICT[resultId].sign ? { color: color(VERDICT[resultId].sign) } : undefined}
          >
            Marcar {VERDICT[resultId].label.toLowerCase()}
          </button>
        ))}
      />
    );
  } else if (opened) {
    detail = (
      <SuggestionDetailDesktop
        {...nav}
        suggestion={opened}
        busy={busy}
        onConfirm={() => onConfirm([opened.betId])}
        onReject={() => onReject([opened.betId], `${opened.game} · proposta recusada`)}
      />
    );
  } else if (openedManual) {
    detail = (
      <ManualDetailDesktop
        {...nav}
        bet={openedManual}
        choice={choice}
        onChoice={(r) => onChoice(openedManual.betId, r)}
        busy={settling}
        onSettle={() => choice != null && onSettle([openedManual.betId], choice)}
      />
    );
  }

  return (
    <div className={CONFERIR_GRID}>
      <section className={cn(DK_CARD, "flex min-h-0 min-w-0 flex-col overflow-hidden")} aria-label="Fila de conferência">
        <div className="shrink-0">
          <DeskTabs
            label="Conferência"
            value={aba}
            onChange={onAba}
            tabs={[
              { value: "bot", label: "Propostas", count: all.length },
              { value: "mao", label: "Na mão", count: manualCount },
            ]}
          />
        </div>
        {(n > 0 || (aba === "bot" && all.length > 0)) && (
          <div className="flex h-[46px] shrink-0 items-center gap-1 overflow-x-auto border-b border-line px-6">
            {n > 0 && (
              <span className="mr-3 flex">
                <SelectCheckButton checked={n === ids.length} indeterminate={n < ids.length} onClick={onSelectAll} label="Selecionar todas" />
              </span>
            )}
            {aba === "bot" ? (
              [{ value: "todas" as const, label: "Todas", sign: 0 }, ...FILTERS.filter((f) => count[f.value])].map((f) => (
                <button
                  key={f.value}
                  type="button"
                  aria-pressed={filtro === f.value}
                  onClick={() => onFiltro(f.value)}
                  className={cn(
                    "flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[12px]",
                    filtro === f.value ? "bg-surface2 font-medium" : "text-ink2 hover:text-foreground",
                  )}
                >
                  {f.value !== "todas" && <span className={cn("size-1.5 rounded-full", !f.sign && "bg-ink3")} style={f.sign ? { background: color(f.sign) } : undefined} />}
                  {f.label}
                  <span className="tabular-nums text-ink3">{formatInt(f.value === "todas" ? all.length : count[f.value])}</span>
                </button>
              ))
            ) : (
              <span className="text-[12px] tabular-nums text-ink3">{n} de {ids.length} selecionadas</span>
            )}
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto">
          {loading ? (
            <ConferirListSkeleton />
          ) : failed ? (
            <DeskError bare onRetry={onRetry} />
          ) : ids.length === 0 ? (
            <DeskState
              bare
              icon={<Check size={22} />}
              title={searching && aba === "bot" ? "Buscando resultados…" : aba === "bot" ? "Nada pra confirmar" : "Tudo liquidado"}
              description={
                searching && aba === "bot"
                  ? "Lendo os placares dos jogos que já terminaram."
                  : aba === "bot"
                    ? "O bot não tem propostas automáticas neste lote."
                    : "Nenhuma aposta esperando você."
              }
            />
          ) : aba === "bot" ? (
            <SuggestionList items={filtered} {...selection} />
          ) : (
            <ManualList items={manual} {...selection} />
          )}
        </div>

        {aba === "bot" && all.length > 0 && !loading && (
          <div className="flex h-[52px] shrink-0 items-center justify-between gap-3 border-t border-line px-6">
            <span className="text-[13px] text-ink3">Se confirmar {all.length === 1 ? "essa" : `as ${formatInt(all.length)}`}</span>
            <span className="text-[14px] font-semibold tabular-nums" style={{ color: total ? color(total) : undefined }}>
              {formatMoney(total, { signed: true })}
            </span>
          </div>
        )}
      </section>

      {wide && !failed && (
        <aside className={cn(DK_CARD, "min-h-0 min-w-0 overflow-hidden")} aria-label="Detalhe">
          {loading ? <ConferirDetailSkeleton /> : detail}
        </aside>
      )}

      {/* Sem largura pro painel: o detalhe (ou o lote) abre numa janela. */}
      {!wide && detail && (
        <>
          {n > 0 ? (
            <div className={cn(DK_CARD, "h-[70dvh] overflow-hidden")}>{detail}</div>
          ) : (
            <DeskModal open onClose={onClose} title="Conferência" className="max-w-[520px]">
              <div className="h-[70dvh]">{detail}</div>
            </DeskModal>
          )}
        </>
      )}
    </div>
  );
}
