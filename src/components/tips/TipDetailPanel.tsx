import { useState } from "react";
import {
  ArrowCounterClockwise,
  ArrowSquareOut,
  Calculator,
  CaretRight,
  Check,
  Alarm as AlarmIcon,
  ClockCountdown,
  Question,
  Warning,
  XCircle,
} from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMoney, formatTime, formatOdd, formatPercent, houseDisplayName, kickoffParts } from "@/lib/format";
import { tipTiming, type TipTimingTone } from "@/lib/tip-schedule";
import { cn } from "@/lib/utils";
import type { TipItem } from "@/api/routes/get-tips";
import type { TipPlanilharInitial } from "./TipCardMobileItem";
import { parseFairOdd } from "@/lib/odd-calc";
import { TipOddCalcSheet } from "./TipOddCalcSheet";
import { pendingAccounts } from "@/lib/tip-accounts";
import { TipAccountsProgress } from "./TipAccountsProgress";
import { TipOverloadNote } from "./TipOverloadNote";

function Stat({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium uppercase tracking-wider text-muted">{label}</p>
      <p className={cn("mt-1 truncate text-lg font-semibold tabular-nums", className)}>{value}</p>
    </div>
  );
}

const TONE_STYLE: Record<TipTimingTone, { icon: string; bg: string }> = {
  soon: { icon: "text-accent-text", bg: "bg-accent/[0.12]" },
  upcoming: { icon: "text-zinc-400", bg: "bg-foreground/[0.06]" },
  live: { icon: "text-warning", bg: "bg-warning/[0.12]" },
  old: { icon: "text-warning", bg: "bg-warning/[0.12]" },
  unknown: { icon: "text-zinc-500", bg: "bg-foreground/[0.06]" },
};

/**
 * Relógio do jogo, embaixo das ações: quanto falta ou há quanto começou, e o
 * dia e a hora por extenso. Na tabela a coluna Início mostra só a hora (ou o
 * dia); o relativo mora aqui.
 */
function TipStartInfo({ eventStartAt }: { eventStartAt: string | null }) {
  const { headline, tone } = tipTiming(eventStartAt);
  const style = TONE_STYLE[tone];
  const Icon = !eventStartAt ? Question : tone === "live" || tone === "old" ? ClockCountdown : AlarmIcon;
  let detail = "Confronto não reconhecido";
  if (eventStartAt) {
    const date = new Date(eventStartAt);
    const { dia, hora, eHoje } = kickoffParts(date);
    const quando =
      eHoje || dia === "Amanhã"
        ? `${dia} às ${hora}`
        : `${date.toLocaleDateString("pt-BR", { weekday: "long" }).replace(/^./, (c) => c.toUpperCase())}, ${dia} às ${hora}`;
    detail = tone === "live" ? `${quando} · odd provavelmente indisponível` : quando;
  }
  return (
    <div className="flex shrink-0 items-center gap-3 border-t border-border px-5 py-3.5">
      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", style.bg)}>
        <Icon size={18} weight="bold" className={style.icon} />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium">{eventStartAt ? headline : "Sem horário"}</span>
        <span className="block truncate text-xs text-muted">{detail}</span>
      </span>
    </div>
  );
}

// Painel fixo à direita da fila. Só mostra o que a tip realmente tem: os
// campos saem todos do texto da mensagem, e o que o extrator não achou vira
// "—" em vez de bloco vazio.
export function TipDetailPanel({
  tip,
  onPlanilhar,
  onDismiss,
  onUndismiss,
  onPlanAccount,
  busy = false,
  hasSelection = false,
}: {
  tip: TipItem;
  onPlanilhar: (initial?: TipPlanilharInitial) => void;
  onDismiss: () => void;
  onUndismiss: () => void;
  onPlanAccount: (accountId: number) => void;
  busy?: boolean;
  hasSelection?: boolean;
}) {
  const [calcOpen, setCalcOpen] = useState(false);
  const fair = parseFairOdd(tip.calcLink);
  const partial = pendingAccounts(tip).length > 0;
  const meta = [tip.sport, tip.house && houseDisplayName(tip.house)].filter(Boolean).join(" · ");

  return (
    <aside aria-label="Detalhes da tip" className={cn(
      "sticky top-24 flex min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-background",
      hasSelection ? "max-h-[calc(100dvh-14rem)]" : "max-h-[calc(100dvh-7rem)]",
    )}>
      <div className="min-h-0 overflow-y-auto overscroll-contain">
      <div className="border-b border-border px-5 py-4">
        <div className="flex items-center gap-2 text-xs">
          {/* O apagado é só do "recebida": no badge, metade da opacidade
              sumia com o status. */}
          <Badge
            variant={
              tip.status === "planilhada" ? "won" : tip.status === "caiu" ? "canceled" : "pending"
            }
          >
            {tip.status === "planilhada" ? "Planilhada" : tip.status === "caiu" ? "Caiu" : "Pendente"}
          </Badge>
          <span className="opacity-50">recebida {formatTime(tip.createdAt)}</span>
        </div>

        <h2 className="mt-3 text-xl font-semibold leading-tight">
          {tip.game ?? "Jogo não identificado"}
        </h2>
        {tip.market && <p className="mt-1 text-sm opacity-70">{tip.market}</p>}
        {meta && <p className="mt-1 text-xs opacity-45">{meta}</p>}

        {tip.overload ? (
          <TipOverloadNote overload={tip.overload} className="mt-3 px-3 py-2.5 [&_p]:text-[13px]" />
        ) : tip.isAviso && (
          <p className="mt-3 flex items-center gap-1.5 text-xs text-warning">
            <Warning size={14} weight="fill" /> SOBRECARGA — confira a odd na casa antes de apostar
          </p>
        )}
      </div>

      {/* min-h-0 junto do flex-1: sem ele o filho com overflow cresce além do
          container e a rolagem vai parar na página inteira. */}
      <div className="px-5 py-4">
        <div className="grid grid-cols-3 gap-4">
          <Stat label="Odd" value={tip.odd != null ? formatOdd(tip.odd) : "—"} />
          <Stat
            label={partial ? "Falta apostar" : "Stake sugerida"}
            value={tip.recommendedStake !== null ? formatMoney(tip.recommendedStake) : "—"}
          />
          <Stat
            label="% da banca"
            value={tip.percent !== null ? formatPercent(tip.percent / 100, { decimals: 2 }) : "—"}
          />
        </div>

        <div className="mt-4 grid grid-cols-3 gap-4">
          <Stat
            label="Lucro potencial"
            value={tip.potentialProfit !== null ? formatMoney(tip.potentialProfit) : "—"}
            className="text-success"
          />
        </div>

        <TipAccountsProgress tip={tip} onPlanAccount={onPlanAccount} className="mt-5" />

        {tip.link && (
          <Button
            asChild
            className="mt-5 w-full justify-center gap-2"
          >
            {/* noreferrer junto do _blank: sem ele a aba da casa recebe
                window.opener e pode navegar esta de volta. */}
            <a href={tip.link} target="_blank" rel="noopener noreferrer">
              <ArrowSquareOut size={16} weight="bold" /> Abrir na casa
            </a>
          </Button>
        )}

        {/* Com odd justa no link a conta é feita aqui, como no celular; sem
            ela só resta a calculadora externa do canal. */}
        {tip.status === "pending" && fair !== null ? (
          <Button variant="secondary" className="mt-2 w-full justify-center gap-2" onClick={() => setCalcOpen(true)}>
            <Calculator size={16} weight="bold" /> Odd mudou?
          </Button>
        ) : tip.calcLink && (
          <Button asChild variant="secondary" className="mt-2 w-full justify-center gap-2">
            <a href={tip.calcLink} target="_blank" rel="noopener noreferrer">
              <Calculator size={16} weight="bold" /> Calcular odd justa
            </a>
          </Button>
        )}

        {/* <details> nativo em vez de estado: fechado por padrao, o texto do
            canal e' longo o bastante pra empurrar o "Planilhar" pra fora da
            area visivel do painel. */}
        <details className="group mt-6">
          <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted hover:text-foreground">
            <CaretRight size={12} weight="bold" className="transition-transform group-open:rotate-90" />
            Mensagem do canal
          </summary>
          <pre className="mt-2 whitespace-pre-wrap break-words rounded-lg border border-border p-3 text-[13px] leading-relaxed opacity-80">
            {tip.text}
          </pre>
        </details>
      </div>

      </div>
      <div className="shrink-0 border-t border-border px-5 py-4">
        {tip.status === "pending" ? (
          <div className="flex gap-2">
            {/* Verde/vermelho porque sao os dois desfechos opostos da tip; o
                azul ficou reservado pro "Abrir na casa", que e' o passo antes
                de decidir. */}
            <Button
              // success-solid/danger-solid: o tom de texto, virando fundo,
              // deixava o rotulo branco em ~2:1 (ver index.css).
              className="h-11 flex-1 border-transparent bg-success-solid text-white hover:bg-success-solid/90"
              onClick={() => onPlanilhar()}
              disabled={busy}
            >
              <Check size={16} weight="bold" /> Planilhar
            </Button>
            <Button
              className="h-11 gap-2 border-transparent bg-danger-solid text-white hover:bg-danger-solid/90 hover:text-white"
              onClick={onDismiss}
              disabled={busy}
            >
              <XCircle size={16} weight="bold" /> {partial ? "Não peguei" : "Caiu"}
            </Button>
          </div>
        ) : tip.status === "caiu" ? (
          <Button variant="secondary" className="h-11 w-full gap-2" onClick={onUndismiss} disabled={busy}>
            <ArrowCounterClockwise size={16} weight="bold" /> Devolver para a fila
          </Button>
        ) : (
          <p className="text-center text-sm opacity-50">
            Já planilhada — o resultado fica em Apostas.
          </p>
        )}
      </div>

      {tip.status === "pending" && <TipStartInfo eventStartAt={tip.eventStartAt} />}

      {/* Monta só aberto: o campo de odd nasce da tip a cada abertura. */}
      {calcOpen && fair !== null && (
        <TipOddCalcSheet
          tip={tip}
          fair={fair}
          open
          desktop
          onOpenChange={setCalcOpen}
          onApostei={(initial) => {
            setCalcOpen(false);
            onPlanilhar(initial);
          }}
          onDismiss={() => {
            setCalcOpen(false);
            onDismiss();
          }}
        />
      )}
    </aside>
  );
}
