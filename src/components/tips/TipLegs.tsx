import type { TipItem } from "@/api/routes/get-tips";
import { BetLegList } from "@/components/apostas/BetLegs";
import { shortLegs } from "@/lib/bet-legs";
import { cn } from "@/lib/utils";

/**
 * Seleções da múltipla na linha da lista: o palpite em destaque e o jogo dele
 * ao lado, uma por linha. Sem largura pros dois, o jogo desce pra baixo dele.
 */
export function TipLegRows({ tip }: { tip: TipItem }) {
  const legs = shortLegs(tip);
  if (!legs) return null;
  return (
    <span className="block space-y-1 [container-type:inline-size]">
      {legs.shared && <span className="block truncate text-[14px] font-medium">{legs.shared}</span>}
      {legs.legs.map((leg, i) => (
        <span key={i} className="block min-w-0 [@container_(min-width:600px)]:flex [@container_(min-width:600px)]:items-baseline [@container_(min-width:600px)]:gap-2.5" title={[leg.market, leg.game].filter(Boolean).join(" · ")}>
          {leg.market && <span className="block max-w-full shrink-0 truncate text-[14px] font-medium">{leg.market}</span>}
          {leg.game && <span className="block min-w-0 truncate text-[12px] text-ink3">{leg.game}</span>}
        </span>
      ))}
    </span>
  );
}

/** O que foi apostado: na múltipla, jogo e palpite de cada seleção; na simples, o mercado. */
export function TipMarket({ tip, className }: { tip: TipItem; className?: string }) {
  const legs = shortLegs(tip);
  if (legs) return <BetLegList legs={legs} className={cn("text-[15px] leading-snug", className)} />;
  return tip.market ? <p className={cn("leading-snug", className)}>{tip.market}</p> : null;
}

/** Título de uma linha: "Múltipla de 2 jogos" ou o jogo. */
export function tipTitle(tip: TipItem): string {
  const legs = shortLegs(tip);
  return legs ? `Múltipla de ${legs.count} jogos` : tip.game ?? "Jogo não identificado";
}

/** Tudo numa frase só, pros subtítulos: "palpite + palpite" ou "mercado · jogo". */
export function tipLine(tip: TipItem): string {
  const legs = shortLegs(tip);
  if (!legs) return [tip.market, tip.game].filter(Boolean).join(" · ");
  return legs.shared ?? legs.legs.map((leg) => leg.market ?? leg.game).join(" + ");
}
