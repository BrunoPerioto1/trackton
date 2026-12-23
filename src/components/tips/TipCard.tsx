import type { ReactNode } from "react";
import {
  ArrowSquareOut,
  CalendarBlank,
  CheckCircle,
  Clock,
  DotsThree,
  Timer,
  Warning,
  XCircle,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { formatMoney, formatOdd, formatPercent, formatTime, houseDisplayName, kickoffParts } from "@/lib/format";
import { cn } from "@/lib/utils";
import { tipTiming } from "@/lib/tip-schedule";
import type { TipItem } from "@/api/routes/get-tips";
import { TipAccountsProgress } from "./TipAccountsProgress";
import { TipOverloadNote } from "./TipOverloadNote";

// % da banca sugerido, nao retorno: sem sinal e sem verde, que liam como EV.
function bankrollShare(value: number) {
  return `${formatPercent(value / 100, { decimals: 2 })} da banca`;
}

/** Seleções de uma múltipla: o canal junta jogos e mercados com " / ". */
export function tipLegs(tip: Pick<TipItem, "game" | "market">): { game: string; market: string | null }[] {
  const games = (tip.game ?? "").split(" / ").map((g) => g.trim()).filter(Boolean);
  if (games.length < 2) return [];
  const markets = (tip.market ?? "").split(" / ").map((m) => m.trim());
  return games.map((game, i) => ({ game, market: markets.length === games.length ? markets[i] : null }));
}

const SOON_MS = 60 * 60_000;

/**
 * Horário do jogo numa linha só: hoje, amanhã ou a data, com quanto falta. Em
 * amarelo quando falta menos de 1 h; sem horário aparece apagado.
 */
export function TipTimeLine({ tip, now = new Date(), multi }: { tip: TipItem; now?: Date; multi?: boolean }) {
  if (!tip.eventStartAt) {
    return (
      <p className="flex items-center gap-2 text-[15px] text-zinc-600">
        <Clock size={18} /> Sem horário
      </p>
    );
  }
  const start = new Date(tip.eventStartAt);
  const diff = start.getTime() - now.getTime();
  const { dia, hora } = kickoffParts(start);
  if (multi) {
    return (
      <p className="flex items-center gap-2 text-[15px] text-zinc-400">
        <CalendarBlank size={18} /> Primeiro jogo {dia.toLowerCase()} {hora}
      </p>
    );
  }
  if (diff > 0 && diff < SOON_MS) {
    return (
      <p className="flex items-center gap-2 text-[15px] font-medium text-warning">
        <Timer size={18} /> Começa em {Math.max(1, Math.round(diff / 60_000))} min
      </p>
    );
  }
  const relative = tipTiming(tip.eventStartAt, now).headline.replace(/^Começa /, "").replace(/^Começou /, "");
  return (
    <p className={cn("flex items-center gap-2 text-[15px]", diff > 0 ? "text-zinc-200" : "text-zinc-500")}>
      <Clock size={18} /> {dia} {hora} · {relative}
    </p>
  );
}

/**
 * Card da tip no celular, enxuto: sem borda e sem pílulas, uma ação só
 * (Apostar) e o ⋯ com o resto. Planilhada e caída trocam os botões por uma
 * linha de status com o atalho que faz sentido.
 */
export function TipCard({
  tip,
  onMore,
  onUndismiss,
  onOpenBet,
  onUnplan,
  onPlanAccount,
  leading,
  selecting = false,
  now,
}: {
  tip: TipItem;
  /** Abre o menu ⋯ (Apostei, Caiu, Odd mudou?, Detalhes). */
  onMore: () => void;
  onUndismiss: () => void;
  /** "Ver aposta" da planilhada. */
  onOpenBet?: () => void;
  /** "Despanilhar" da planilhada: pede confirmação antes. */
  onUnplan: () => void;
  /** Planilha uma das contas que faltam. */
  onPlanAccount: (accountId: number) => void;
  /** À esquerda do conteúdo: a caixa de marcar no modo de seleção. */
  leading?: ReactNode;
  /** Modo de seleção: os botões somem e o card inteiro vira o alvo do toque. */
  selecting?: boolean;
  now?: Date;
}) {
  const pending = tip.status === "pending";
  const caiu = tip.status === "caiu";
  const legs = tipLegs(tip);
  const multi = legs.length > 1;

  return (
    <article className="flex gap-3.5 p-5">
      {leading && <div className="pt-0.5">{leading}</div>}
      <div className="min-w-0 flex-1 space-y-4">
        <div className={cn("flex items-start gap-3", caiu && "opacity-60")}>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-zinc-500">
              {tip.house && `${houseDisplayName(tip.house)} · `}recebida {formatTime(tip.createdAt)}
            </p>
            {multi ? (
              <h3 className="mt-1 flex items-center gap-2 text-lg font-semibold leading-snug">
                Múltipla
                <span className="rounded-md bg-foreground/[0.08] px-2 py-0.5 text-[13px] font-medium text-zinc-300">{legs.length} jogos</span>
              </h3>
            ) : (
              <h3 className="mt-1 text-lg font-semibold leading-snug text-foreground">{tip.game ?? "Jogo não identificado"}</h3>
            )}
            {!multi && tip.market && <p className="mt-1.5 text-[15px] leading-snug text-zinc-400">{tip.market}</p>}
            {pending && (
              <div className="mt-2.5">
                <TipTimeLine tip={tip} now={now} multi={multi} />
              </div>
            )}
          </div>
          {(tip.odd !== null || tip.percent !== null) && (
            <div className="shrink-0 text-right">
              {tip.odd !== null && <p className="text-[30px] font-bold leading-none tabular-nums">{formatOdd(tip.odd, { decimals: 2 })}</p>}
              {tip.percent !== null && <p className="mt-2 text-[13px] tabular-nums text-zinc-500">{bankrollShare(tip.percent)}</p>}
            </div>
          )}
        </div>

        {/* Cada seleção numa linha, presa por um fio à esquerda: lê como um bloco só. */}
        {multi && (
          <ul className={cn("space-y-3 border-l-2 border-foreground/15 pl-4", caiu && "opacity-60")}>
            {legs.map((leg, i) => (
              <li key={i}>
                <p className="text-base text-foreground">{leg.game}</p>
                {leg.market && <p className="text-[15px] text-zinc-400">{leg.market}</p>}
              </li>
            ))}
            {!legs[0].market && tip.market && <li className="text-[15px] text-zinc-400">{tip.market}</li>}
          </ul>
        )}

        {pending && tip.overload && !selecting && <TipOverloadNote overload={tip.overload} />}

        {pending && tip.isAviso && !tip.overload && !selecting && (
          <div className="flex items-center gap-3 rounded-xl bg-warning/[0.1] px-4 py-3 text-warning">
            <Warning size={22} className="shrink-0" />
            <div className="min-w-0 text-[15px] leading-snug">
              <p className="font-semibold">Odd com sobrecarga</p>
              <p>Confira na casa antes de apostar</p>
            </div>
          </div>
        )}

        {!selecting && <TipAccountsProgress tip={tip} onPlanAccount={onPlanAccount} />}

        {pending && !selecting && (
          <div className="flex gap-3">
            <Button asChild={!!tip.link} disabled={!tip.link} className="h-14 min-w-0 flex-1 rounded-xl text-[17px] font-semibold [&_svg]:size-5">
              {tip.link ? (
                // noreferrer junto do _blank: sem ele a aba da casa recebe
                // window.opener e pode navegar esta de volta.
                <a href={tip.link} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
                  <ArrowSquareOut weight="bold" />
                  <span className="truncate">
                    {tip.recommendedStake !== null ? `Apostar ${formatMoney(tip.recommendedStake)}` : "Abrir na casa"}
                  </span>
                </a>
              ) : (
                <span>Sem link da casa</span>
              )}
            </Button>
            <button
              type="button"
              onClick={onMore}
              aria-label="Mais ações da tip"
              className="press flex h-14 w-16 shrink-0 items-center justify-center rounded-xl bg-foreground/[0.07] text-zinc-200"
            >
              <DotsThree size={26} weight="bold" />
            </button>
          </div>
        )}

        {tip.status === "planilhada" && !selecting && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-foreground/[0.08] pt-4">
            <CheckCircle size={20} className="shrink-0 text-success" />
            <span className="-ml-3 min-w-0 flex-1 basis-3/4 truncate text-base font-semibold text-success">
              Planilhada
              {tip.accounts?.length
                ? ` · ${formatMoney(tip.accounts.reduce((sum, a) => sum + a.stake, 0))}${tip.accounts.length > 1 ? ` em ${tip.accounts.length} contas` : ` na ${tip.accounts[0].name}`}`
                : tip.recommendedStake !== null
                  ? ` · ${formatMoney(tip.recommendedStake)}`
                  : ""}
            </span>
            {onOpenBet && tip.betId && (
              <button type="button" onClick={onOpenBet} className="shrink-0 text-base font-medium text-accent-text">
                Ver aposta
              </button>
            )}
            <button type="button" onClick={onUnplan} className="shrink-0 text-base font-medium text-zinc-400">
              Despanilhar
            </button>
          </div>
        )}

        {caiu && !selecting && (
          <div className="flex items-center gap-2 border-t border-foreground/[0.08] pt-4">
            <XCircle size={20} className="shrink-0 text-zinc-500" />
            <span className="min-w-0 flex-1 truncate text-base font-semibold text-zinc-400">Caiu</span>
            <button type="button" onClick={onUndismiss} className="shrink-0 text-base font-medium text-accent-text">
              Voltar a pendente
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

