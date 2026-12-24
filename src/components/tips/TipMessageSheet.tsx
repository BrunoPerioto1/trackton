import { ArrowSquareOut, Calculator, CaretRight, LinkSimple } from "@phosphor-icons/react";
import { BottomSheet } from "@/components/apostas/BottomSheet";
import { Button } from "@/components/ui/button";
import { actionToast } from "@/lib/action-toast";
import { formatKickoff, formatMoney, formatOdd, formatPercent, formatTime, houseDisplayName } from "@/lib/format";
import { TipMarket, tipTitle } from "./TipLegs";
import { cn } from "@/lib/utils";
import type { TipItem } from "@/api/routes/get-tips";

// O canal manda um bloco de emojis; aqui ele vira uma tabela de 2 linhas com
// os números que importam, e a mensagem já vem aberta, como citação: é o que
// se confere quando algo parece estranho.
export function TipMessageSheet({
  tip,
  fair,
  open,
  onOpenChange,
  onOpenCalc,
}: {
  tip: TipItem;
  fair: number | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Ausente quando a tip não traz odd justa: aí não há conta pra fazer aqui. */
  onOpenCalc?: () => void;
}) {
  const casa = tip.house ? houseDisplayName(tip.house) : null;
  // Vantagem = odd ÷ odd justa: é o porquê da tip.
  const edge = tip.odd !== null && fair !== null ? tip.odd / fair - 1 : null;
  const stats: { label: string; value: string; tone?: string }[] = [
    { label: "Odd", value: tip.odd !== null ? formatOdd(tip.odd) : "sem" , tone: tip.odd === null ? "text-zinc-600" : undefined },
    { label: "Odd justa", value: fair !== null ? formatOdd(fair) : "sem", tone: fair === null ? "text-zinc-600" : "text-zinc-300" },
    { label: "Vantagem", value: edge !== null ? formatPercent(edge, { signed: true }) : "sem", tone: edge === null ? "text-zinc-600" : edge > 0 ? "text-success" : "text-danger" },
    { label: "Stake", value: tip.recommendedStake !== null ? formatMoney(tip.recommendedStake) : "sem", tone: tip.recommendedStake === null ? "text-zinc-600" : undefined },
    { label: "Da banca", value: tip.percent !== null ? formatPercent(tip.percent / 100, { decimals: 2 }) : "sem", tone: tip.percent === null ? "text-zinc-600" : "text-zinc-300" },
    { label: "Limite", value: tip.limit !== null ? formatMoney(tip.limit, { cents: "auto" }) : "sem", tone: tip.limit === null ? "text-zinc-600" : "text-zinc-300" },
  ];
  const when = tip.eventStartAt ? formatKickoff(tip.eventStartAt) : "sem horário";

  const copyLink = async () => {
    if (!tip.link) return;
    try {
      await navigator.clipboard.writeText(tip.link);
      actionToast.success({ title: "Link copiado" });
    } catch {
      actionToast.error({ description: "Não foi possível copiar o link." });
    }
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={tip.game ? tipTitle(tip) : "Mensagem do canal"}
      subtitle={
        <>
          <TipMarket tip={tip} className="text-base text-zinc-300" />
          <span className="mt-1 block text-sm text-zinc-500">{[casa, tip.sport, when].filter(Boolean).join(" · ")}</span>
        </>
      }
      footer={
        tip.link ? (
          <div className="flex gap-3">
            <Button asChild className="h-14 min-w-0 flex-1 rounded-2xl text-base font-semibold [&_svg]:size-5">
              <a href={tip.link} target="_blank" rel="noopener noreferrer">
                <ArrowSquareOut weight="bold" />
                <span className="truncate">{casa ? `Apostar na ${casa}` : "Apostar na casa"}</span>
              </a>
            </Button>
            <button
              type="button"
              aria-label="Copiar link"
              onClick={copyLink}
              className="press flex h-14 w-16 shrink-0 items-center justify-center rounded-2xl bg-foreground/[0.07] text-zinc-200"
            >
              <LinkSimple size={22} />
            </button>
          </div>
        ) : undefined
      }
    >
      <div className="space-y-5 pb-2">
        <div className="grid grid-cols-3 overflow-hidden rounded-2xl bg-foreground/[0.045]">
          {stats.map((s, i) => (
            <div key={s.label} className={cn("min-w-0 py-4 pl-4 pr-2", i >= 3 && "border-t border-foreground/[0.06]")}>
              <p className="whitespace-nowrap text-[11px] font-medium uppercase tracking-wider text-zinc-500">{s.label}</p>
              <p className={cn("mt-1 whitespace-nowrap text-lg font-semibold tabular-nums min-[390px]:text-xl", s.tone)}>{s.value}</p>
            </div>
          ))}
        </div>

        {onOpenCalc && (
          <button
            type="button"
            onClick={onOpenCalc}
            className="press flex h-14 w-full items-center gap-3 rounded-2xl border border-foreground/[0.1] px-4 text-base text-foreground"
          >
            <Calculator size={22} className="text-zinc-300" />
            Odd mudou? Ver se ainda vale
            <CaretRight size={15} className="ml-auto text-zinc-500" />
          </button>
        )}

        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">Mensagem do canal · {formatTime(tip.createdAt)}</p>
          <pre className="mt-3 whitespace-pre-wrap break-words border-l-2 border-foreground/15 pl-4 font-mono text-sm leading-relaxed text-zinc-300">
            {tip.text}
          </pre>
        </div>
      </div>
    </BottomSheet>
  );
}
