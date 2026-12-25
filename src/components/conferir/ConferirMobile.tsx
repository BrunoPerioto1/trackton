import { useState } from "react";
import { Check, CheckCircle, CircleNotch, Checks, DotsThree, MagnifyingGlassMinus, MinusCircle, XCircle } from "@phosphor-icons/react";
import { ResultIdEnum } from "@/api/routes/get-bets";
import type { BetItem } from "@/api/routes/get-bets";
import type { SettlementQueue, SettlementReviewItem, SettlementSuggestion } from "@/api/routes/get-settlement";
import { BottomSheet } from "@/components/apostas/BottomSheet";
import { LiquidarSheet } from "@/components/apostas/LiquidarSheet";
import { MobileStackBar, MobileTopBar, SelectionTopBar } from "@/components/layout/MobileHeader";
import { RowGroup, SelectSlot, SheetButton } from "@/components/ui/sheet-parts";
import { ListCardSkeleton, Skeleton } from "@/components/ui/skeleton";
import { useLongPress } from "@/hooks/apostas/use-long-press";
import { usePerformanceColor } from "@/hooks/use-performance-color";
import { formatDate, formatInt, formatMoney, formatOdd, formatTime } from "@/lib/format";
import { tapHaptic } from "@/lib/haptics";
import { aguardandoResultado, lucroSugerido, motivoCurto, resultSign } from "@/lib/settlement-view";
import { cn } from "@/lib/utils";
import { stagger } from "@/lib/motion";
import { marketText } from "@/lib/bet-legs";
import { hasVisual } from "@/lib/market-visual";
import { MarketVisual } from "./MarketVisual";
import type { useSelecao } from "./selection";

type Aba = "bot" | "mao";
export type Filtro = "todas" | "ganhou" | "perdeu" | "anulada";
type Sel = ReturnType<typeof useSelecao>;

const ROTULO: Record<number, string> = { [ResultIdEnum.WON]: "Ganhou", [ResultIdEnum.LOST]: "Perdeu", [ResultIdEnum.HALF_WON]: "Meio ganha", [ResultIdEnum.HALF_LOST]: "Meio perdida" };
const placar = (s: { homeScore: number | null; awayScore: number | null }) =>
  s.homeScore != null && s.awayScore != null ? `Placar ${s.homeScore} × ${s.awayScore}` : null;

/** Segmentado "Do bot · Na mão" no topo da Conferência. */
function Abas({ aba, onChange, bot, mao }: { aba: Aba; onChange: (a: Aba) => void; bot: number; mao: number }) {
  return (
    <div role="tablist" className="grid grid-cols-2 gap-1 rounded-2xl bg-foreground/[0.06] p-1">
      {([
        ["bot", "Do bot", bot],
        ["mao", "Na mão", mao],
      ] as const).map(([value, label, n]) => (
        <button
          key={value}
          type="button"
          role="tab"
          aria-selected={aba === value}
          onClick={() => onChange(value)}
          className={cn(
            "press flex h-12 items-center justify-center gap-2 rounded-xl text-[17px] font-medium transition-colors",
            aba === value ? "bg-foreground/[0.09] text-foreground" : "text-zinc-400",
          )}
        >
          {label}
          <span className="rounded-md bg-foreground/[0.1] px-1.5 text-[13px] tabular-nums text-zinc-300">{formatInt(n)}</span>
        </button>
      ))}
    </div>
  );
}

/** Linha da proposta: o mercado, o jogo e o que o bot apurou; à direita o veredito e o efeito. */
function PropostaLinha({ s, sel, onOpen }: { s: SettlementSuggestion; sel: Sel; onOpen: () => void }) {
  const color = usePerformanceColor();
  const sign = resultSign(s.suggestedResultId);
  const lucro = lucroSugerido(s);
  const checked = sel.selected.has(s.betId);
  // Segurar uma proposta entra no modo seleção, igual em Apostas e Tips.
  const longPress = useLongPress(() => {
    if (sel.selecting) return;
    tapHaptic();
    sel.ligar();
    sel.toggle(s.betId);
  });
  const contexto = [s.game, placar(s)].filter(Boolean).join(" · ");
  return (
    <li
      role={sel.selecting ? "checkbox" : "button"}
      aria-checked={sel.selecting ? checked : undefined}
      tabIndex={0}
      onClick={() => (sel.selecting ? sel.toggle(s.betId) : onOpen())}
      {...longPress}
      className={cn("press flex select-none items-center gap-3.5 px-5 py-4", checked && "bg-accent/[0.1]")}
    >
      <SelectSlot show={sel.selecting} checked={checked} />
      <div className="min-w-0 flex-1">
        <p className="text-[17px] font-medium leading-snug">{marketText(s)}</p>
        <p className="mt-0.5 text-[15px] leading-snug text-zinc-500">{contexto}</p>
      </div>
      <div className="shrink-0 text-right tabular-nums">
        <p className="text-sm font-medium" style={{ color: sign ? color(sign) : "var(--color-muted)" }}>
          {ROTULO[s.suggestedResultId] ?? "Anulada"}
        </p>
        <p className="text-lg font-semibold" style={{ color: sign ? color(lucro) : undefined }}>
          {sign ? `${lucro > 0 ? "+" : ""}${formatMoney(lucro)}` : formatMoney(0)}
        </p>
      </div>
    </li>
  );
}

/** Na mão: por que o bot não conferiu, em amarelo, e o Liquidar ao lado. */
function MaoLinha({ b, onLiquidar }: { b: SettlementReviewItem; onLiquidar: () => void }) {
  const esperando = aguardandoResultado(b);
  return (
    <li className="flex items-center gap-3 px-5 py-4">
      <div className="min-w-0 flex-1">
        <p className="text-[17px] font-medium leading-snug">{marketText(b)}</p>
        <p className="mt-0.5 text-[15px] leading-snug text-zinc-500 tabular-nums">
          {b.game} · {formatMoney(Number(b.stake), { cents: "auto" })} @ {formatOdd(b.odd)}
        </p>
        <p className={cn("mt-1 flex items-center gap-1.5 text-sm", esperando ? "text-zinc-500" : "text-warning")}>
          <MagnifyingGlassMinus size={16} className="shrink-0" />
          {motivoCurto(b)}
        </p>
      </div>
      <button type="button" onClick={onLiquidar} className="press h-11 shrink-0 rounded-xl bg-accent/[0.16] px-4 text-base font-semibold text-accent-text">
        Liquidar
      </button>
    </li>
  );
}

/** Aposta da aba Na mão no formato que a folha de Liquidar das Apostas lê. */
const comoAposta = (b: SettlementReviewItem): BetItem => ({
  id: b.betId,
  game: b.game,
  market: b.market,
  stake: b.stake,
  odd: b.odd,
  houseId: 0,
  sport: b.sport ?? "",
  profit: null,
  betTime: b.eventStartAt ?? new Date().toISOString(),
  eventStartAt: b.eventStartAt,
  resultId: ResultIdEnum.PENDING,
  resultName: "Pendente",
});

/**
 * Proposta em tela cheia: a aposta, o que o bot propõe, por quê, e o placar
 * como contexto. Confirmar fica embaixo, ao alcance do polegar.
 */
function PropostaTela({
  s,
  posicao,
  total,
  busy,
  onClose,
  onConfirm,
  onReject,
  onCorrigir,
}: {
  s: SettlementSuggestion;
  posicao: number;
  total: number;
  busy: boolean;
  onClose: () => void;
  onConfirm: () => void;
  onReject: () => void;
  onCorrigir: () => void;
}) {
  const color = usePerformanceColor();
  const [menu, setMenu] = useState(false);
  const sign = resultSign(s.suggestedResultId);
  const cor = sign ? color(sign) : "var(--color-text)";
  const lucro = lucroSugerido(s);
  const rotulo = ROTULO[s.suggestedResultId] ?? "Anulada";
  const porques = (s.explanation ?? "").split(";").map((t) => t.trim()).filter(Boolean);
  const legs = hasVisual(s.legs) ? s.legs : null;
  const Icone = sign > 0 ? CheckCircle : sign < 0 ? XCircle : MinusCircle;
  const quando = s.eventStartAt ? `${formatDate(s.eventStartAt).slice(0, 5)} ${formatTime(s.eventStartAt)}` : null;

  return (
    <div className="animate-screen-in fixed inset-0 z-50 flex flex-col bg-background sm:hidden">
      <MobileStackBar
        title={`Proposta ${posicao} de ${total}`}
        subtitle={[s.game, quando].filter(Boolean).join(" · ")}
        back={onClose}
        action={
          <button type="button" onClick={() => setMenu(true)} aria-label="Mais ações" className="flex h-11 w-11 items-center justify-center text-zinc-300">
            <DotsThree size={26} weight="bold" />
          </button>
        }
      />
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-6 pt-2">
        <div>
          <h2 className="text-2xl font-semibold leading-tight tracking-tight">{marketText(s)}</h2>
          <p className="mt-1 text-base tabular-nums text-zinc-400">
            @{formatOdd(s.odd, { decimals: 2 })} · {formatMoney(s.stake, { cents: "auto" })}
          </p>
        </div>

        <div
          className="rounded-2xl border px-5 py-4"
          style={sign ? { borderColor: `color-mix(in srgb, ${cor} 35%, transparent)`, background: `color-mix(in srgb, ${cor} 8%, transparent)` } : undefined}
        >
          <div className="flex justify-between text-xs font-semibold uppercase tracking-[0.08em]" style={{ color: sign ? cor : undefined }}>
            <span>O bot propõe</span>
            <span>{sign > 0 ? "Lucro" : sign < 0 ? "Prejuízo" : "Devolvido"}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3 whitespace-nowrap text-[clamp(24px,8vw,32px)] font-bold tabular-nums leading-tight" style={{ color: cor }}>
            <span>{rotulo}</span>
            <span className="ml-auto">{sign ? `${lucro > 0 ? "+" : ""}${formatMoney(lucro)}` : formatMoney(s.stake)}</span>
          </div>
        </div>

        <div className="rounded-2xl bg-foreground/[0.045] px-5 py-4">
          {legs ? (
            <>
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-zinc-500">Por quê</p>
              <div className="mt-2"><MarketVisual legs={legs} market={s.market} sport={s.sport} score={null} /></div>
            </>
          ) : porques.length > 0 && (
            <>
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-zinc-500">Por quê</p>
              <ul className="mt-3 space-y-2.5">
                {porques.map((p, i) => (
                  <li key={i} className="flex items-start gap-3 text-[17px] font-medium leading-snug">
                    <Icone size={22} className="mt-0.5 shrink-0" style={{ color: cor }} />
                    {p}
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className={cn("flex items-center justify-between gap-3 text-[15px]", (legs || porques.length > 0) && "mt-4 border-t border-foreground/[0.08] pt-3.5")}>
            <span className="shrink-0 text-zinc-500">Placar final</span>
            <span className="text-right font-semibold tabular-nums">
              {s.homeScore != null && s.awayScore != null ? s.game.replace(/\s+x\s+/i, ` ${s.homeScore} × ${s.awayScore} `) : "sem placar"}
            </span>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-[0.75fr_1.6fr] gap-3 border-t border-foreground/[0.08] px-5 pt-4" style={{ paddingBottom: "calc(16px + env(safe-area-inset-bottom))" }}>
        <button type="button" disabled={busy} onClick={onReject} className="press h-14 rounded-2xl bg-foreground/[0.07] text-base font-semibold text-zinc-300 disabled:opacity-50">
          Recusar
        </button>
        <SheetButton disabled={busy} onClick={onConfirm}>
          <Check weight="bold" /> {rotulo.startsWith("Meio") ? "Confirmar" : `Confirmar ${rotulo.toLowerCase()}`}
        </SheetButton>
      </div>

      <BottomSheet open={menu} onOpenChange={setMenu} title={marketText(s)}>
        <RowGroup className="mb-4">
          <button
            type="button"
            onClick={() => {
              setMenu(false);
              onCorrigir();
            }}
            className="press flex min-h-[64px] w-full flex-col items-start justify-center px-5 text-left"
          >
            <span className="text-[17px] font-semibold">Corrigir à mão</span>
            <span className="text-sm text-zinc-400">Escolher outro resultado na folha de Liquidar</span>
          </button>
        </RowGroup>
      </BottomSheet>
    </div>
  );
}

export interface ConferirMobileProps {
  aba: Aba;
  onAba: (a: Aba) => void;
  lista: SettlementSuggestion[];
  filtrada: SettlementSuggestion[];
  filtro: Filtro;
  onFiltro: (f: Filtro) => void;
  contaDe: Record<Exclude<Filtro, "todas">, number>;
  naMao: SettlementReviewItem[];
  nMao: number;
  carregando: boolean;
  carregandoMao: boolean;
  buscando: boolean;
  /** Fila do menu: diz quantas apostas o bot está lendo na primeira carga. */
  fila?: SettlementQueue;
  vazioTotal: boolean;
  ocupado: boolean;
  sel: Sel;
  confirmar: (ids: number[]) => void;
  recusar: (ids: number[], title?: string) => void;
  /** Grava o resultado escolhido à mão (Na mão e "Corrigir à mão"). */
  finalizar: (id: number, resultId: ResultIdEnum, cashoutValue?: number) => void;
}

/** Conferência no celular: aba da barra de baixo (o aviso de Apostas também leva aqui). */
export function ConferirMobile(p: ConferirMobileProps) {
  const color = usePerformanceColor();
  const [aberta, setAberta] = useState<number | null>(null);
  const [liquidando, setLiquidando] = useState<BetItem | null>(null);
  const { sel } = p;

  const idx = aberta == null ? -1 : p.filtrada.findIndex((s) => s.betId === aberta);
  const proposta = idx >= 0 ? p.filtrada[idx] : null;
  const avancar = () => setAberta(p.filtrada[idx + 1]?.betId ?? p.filtrada[idx - 1]?.betId ?? null);

  const marcadas = p.filtrada.filter((s) => sel.selected.has(s.betId));
  const somadas = sel.selecting ? marcadas : p.filtrada;
  const total = somadas.reduce((t, s) => t + lucroSugerido(s), 0);
  const subtitulo = p.vazioTotal ? "tudo em dia" : p.aba === "bot" ? "nada é gravado sem você" : "o bot não achou o resultado destas";

  const todosChips: { value: Filtro; label: string; n: number; dot?: string }[] = [
    { value: "todas", label: "Todas", n: p.lista.length },
    { value: "ganhou", label: "Ganhou", n: p.contaDe.ganhou, dot: color(1) },
    { value: "perdeu", label: "Perdeu", n: p.contaDe.perdeu, dot: color(-1) },
    { value: "anulada", label: "Anulada", n: p.contaDe.anulada, dot: "var(--color-muted)" },
  ];
  const chips = todosChips.filter((c) => c.value === "todas" || c.n > 0);

  return (
    <div className="sm:hidden">
      {sel.selecting && (
        <SelectionTopBar count={sel.selected.size} total={p.filtrada.length} onClose={sel.sair} onToggleAll={sel.toggleTodas} />
      )}
      <MobileTopBar title="Conferência" subtitle={subtitulo} />

      <div className={cn("space-y-4 px-4 pt-1", p.aba === "bot" && p.lista.length > 0 ? "pb-48" : "pb-10")}>
        <Abas aba={p.aba} onChange={p.onAba} bot={p.lista.length} mao={p.nMao} />

        {p.vazioTotal ? (
          <div className="flex min-h-[55dvh] flex-col items-center justify-center px-6 text-center" aria-live="polite">
            <span className="grid size-16 place-items-center rounded-full" style={{ color: color(1), background: `color-mix(in srgb, ${color(1)} 12%, transparent)` }}>
              <Check size={30} weight="bold" />
            </span>
            <p className="mt-5 text-2xl font-semibold">Tudo conferido</p>
            <p className="mt-2 max-w-[300px] text-[17px] leading-relaxed text-zinc-400">Quando um jogo acabar, o bot propõe o resultado aqui.</p>
          </div>
        ) : p.aba === "bot" ? (
          p.carregando ? (
            <div className="space-y-4" role="status" aria-label="Lendo os placares">
              {/* Dizer quantas estão sendo lidas, com a barra andando, evita a
                  sensação de travado (era assim antes da tela enxuta). */}
              <div className="space-y-2 px-1 animate-fade-in">
                <p className="text-[17px] font-medium text-foreground">Lendo os placares</p>
                <p className="text-[15px] text-zinc-500">
                  {p.fila?.settleable
                    ? `${formatInt(p.fila.settleable)} de ${formatInt(p.fila.pending)} apostas pendentes · pode levar alguns segundos`
                    : "pode levar alguns segundos"}
                </p>
                <div className="h-1 overflow-hidden rounded-full bg-foreground/[0.06]">
                  <div className="h-full w-1/3 animate-pulse rounded-full bg-accent" />
                </div>
              </div>
              <div className="flex gap-2">
                {[24, 28, 24].map((w, i) => (
                  <Skeleton key={i} className="h-11 shrink-0 rounded-full" style={{ width: w * 4 }} delay={i * 40} />
                ))}
              </div>
              <div className="flex items-center justify-between px-1">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-6 w-24" />
              </div>
              <ListCardSkeleton rows={4} delay={120} />
            </div>
          ) : p.lista.length === 0 ? (
            <p className="flex items-center justify-center gap-2.5 py-12 text-center text-[15px] text-zinc-500 animate-fade-in" aria-live="polite">
              {p.buscando && <CircleNotch size={18} className="shrink-0 animate-spin" />}
              {p.buscando ? "Lendo os placares dos jogos que já terminaram…" : "Nada pra confirmar agora."}
            </p>
          ) : (
            <>
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] animate-rise stagger">
                {chips.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    aria-pressed={p.filtro === c.value}
                    onClick={() => p.onFiltro(c.value)}
                    className={cn(
                      "press flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-base font-medium tabular-nums",
                      p.filtro === c.value ? "bg-foreground text-background" : "bg-foreground/[0.07] text-zinc-300",
                    )}
                  >
                    {c.dot && <span className="size-2 rounded-full" style={{ background: c.dot }} />}
                    {c.label} {c.n}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between px-1 animate-rise stagger" style={stagger(1)}>
                <span className="text-[15px] text-zinc-400">{sel.selecting ? `Se confirmar ${marcadas.length === 1 ? "a marcada" : `as ${marcadas.length}`}` : "Se confirmar tudo"}</span>
                <span className="text-xl font-bold tabular-nums" style={{ color: color(total) }}>
                  {total > 0 ? "+" : ""}
                  {formatMoney(total)}
                </span>
              </div>
              <ul className="overflow-hidden rounded-2xl bg-card divide-y divide-foreground/[0.06] animate-rise stagger" style={stagger(2)}>
                {p.filtrada.map((s) => (
                  <PropostaLinha key={s.betId} s={s} sel={sel} onOpen={() => setAberta(s.betId)} />
                ))}
              </ul>
            </>
          )
        ) : p.carregandoMao ? (
          <div role="status" aria-label="Carregando">
            <ListCardSkeleton rows={3} />
          </div>
        ) : p.naMao.length === 0 ? (
          <p className="py-12 text-center text-[15px] text-zinc-500">Nenhuma aposta esperando você.</p>
        ) : (
          <ul className="overflow-hidden rounded-2xl bg-card divide-y divide-foreground/[0.06] animate-rise stagger">
            {p.naMao.map((b) => (
              <MaoLinha key={b.betId} b={b} onLiquidar={() => setLiquidando(comoAposta(b))} />
            ))}
          </ul>
        )}
      </div>

      {/* O normal é revisar; confirmar em lote é a ação de baixo. */}
      {p.aba === "bot" && p.filtrada.length > 0 && !sel.selecting && (
        // Em cima da barra de baixo (54px + o padding dela).
        <div className="fixed inset-x-0 z-30 space-y-1 border-t border-foreground/[0.08] bg-background px-5 pt-4 pb-2" style={{ bottom: "calc(54px + max(8px, env(safe-area-inset-bottom)))" }}>
          <SheetButton disabled={p.ocupado} onClick={() => setAberta(p.filtrada[0].betId)}>
            Revisar uma a uma
          </SheetButton>
          <button
            type="button"
            disabled={p.ocupado}
            onClick={() => p.confirmar(p.filtrada.map((s) => s.betId))}
            className="press flex h-12 w-full items-center justify-center gap-2 text-base font-semibold text-accent-text disabled:opacity-50"
          >
            Confirmar {p.filtrada.length === 1 ? "a proposta" : `as ${p.filtrada.length}`}
          </button>
        </div>
      )}

      {sel.selecting && (
        <div className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-[auto_1fr] gap-3 border-t border-foreground/[0.08] bg-background px-5 pt-4" style={{ paddingBottom: "calc(16px + env(safe-area-inset-bottom))" }}>
          <button
            type="button"
            disabled={!sel.selected.size || p.ocupado}
            onClick={() => p.recusar(sel.ids)}
            className="press h-14 rounded-2xl bg-foreground/[0.07] px-6 text-base font-semibold text-danger disabled:opacity-50"
          >
            Recusar
          </button>
          <SheetButton disabled={!sel.selected.size || p.ocupado} onClick={() => p.confirmar(sel.ids)}>
            <Checks weight="bold" />
            Confirmar {sel.selected.size === 1 ? "1" : `as ${sel.selected.size}`}
          </SheetButton>
        </div>
      )}

      {proposta && (
        <PropostaTela
          key={proposta.betId}
          s={proposta}
          posicao={idx + 1}
          total={p.filtrada.length}
          busy={p.ocupado}
          onClose={() => setAberta(null)}
          onConfirm={() => {
            p.confirmar([proposta.betId]);
            avancar();
          }}
          onReject={() => {
            p.recusar([proposta.betId], `${proposta.game} · proposta recusada`);
            avancar();
          }}
          onCorrigir={() => setLiquidando({ ...comoAposta({ ...proposta, reason: null }), houseName: undefined })}
        />
      )}

      {liquidando && (
        <LiquidarSheet
          nested={false}
          open
          onOpenChange={(o) => !o && setLiquidando(null)}
          aposta={liquidando}
          suggestedResultId={proposta?.betId === liquidando.id ? proposta.suggestedResultId : undefined}
          onFinalize={(id, resultId, cashoutValue) => {
            p.finalizar(id, resultId, cashoutValue);
            if (proposta?.betId === id) avancar();
          }}
          onDone={() => setLiquidando(null)}
        />
      )}
    </div>
  );
}
