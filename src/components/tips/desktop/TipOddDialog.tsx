import { useState } from "react";
import { Check, CheckCircle, WarningCircle, X, XCircle } from "@phosphor-icons/react";
import { DeskModal, DeskModalBody, DeskModalFooter } from "@/components/desktop/modal";
import { DK_PRIMARY, DK_SECONDARY } from "@/components/desktop/styles";
import { oddLabel } from "@/components/apostas/desktop/bet-display";
import { useMe } from "@/hooks/queries/use-me";
import { evaluateOdd, type OddVerdict } from "@/lib/odd-calc";
import { formatMoney, formatPercent, parsePtBrNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TipItem } from "@/api/routes/get-tips";

const VERDICT: Record<OddVerdict, { icon: typeof CheckCircle; title: string; box: string; text: string }> = {
  ok: { icon: CheckCircle, title: "Ainda vale", box: "bg-success/10", text: "text-success" },
  warn: { icon: WarningCircle, title: "Vale pouco", box: "bg-warn-soft", text: "text-warning" },
  bad: { icon: XCircle, title: "Não vale mais", box: "bg-danger/10", text: "text-danger" },
};

/** "A odd ainda vale?": a mesma conta da folha do celular. "Usar" só preenche o painel. */
export function TipOddDialog({
  tip,
  fair,
  onClose,
  onUse,
  onDismiss,
}: {
  tip: TipItem;
  fair: number;
  onClose: () => void;
  onUse: (values: { stake: number | null; odd: number }) => void;
  onDismiss: () => void;
}) {
  const { me } = useMe();
  const bankroll = me?.stake != null ? Number(me.stake) : null;
  const [input, setInput] = useState(tip.odd !== null ? oddLabel(tip.odd) : "");
  const odd = parsePtBrNumber(input);
  const result = Number.isFinite(odd) && odd > 1 ? evaluateOdd({ odd, fair, tipOdd: tip.odd, limit: tip.limit, bankroll }) : null;
  const verdict = result ? VERDICT[result.verdict] : null;
  const worth = result !== null && result.verdict !== "bad";

  const body = !result
    ? null
    : result.verdict === "bad"
      ? `A ${oddLabel(odd)} está abaixo da odd justa (${oddLabel(fair)}). Melhor marcar como caiu.`
      : result.verdict === "warn"
        ? `A ${oddLabel(odd)} mal passa da odd justa. Se entrar, a stake cai junto.`
        : tip.odd !== null && odd < tip.odd
          ? `Caiu de ${oddLabel(tip.odd)} para ${oddLabel(odd)}, mas segue acima da odd justa (${oddLabel(fair)}).`
          : `A ${oddLabel(odd)} segue acima da odd justa (${oddLabel(fair)}).`;

  return (
    <DeskModal
      open
      onClose={onClose}
      title="A odd ainda vale?"
      subtitle={[tip.market, tip.game].filter(Boolean).join(" · ")}
      className="max-w-[364px]"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (result && worth) onUse({ stake: result.stake, odd });
        }}
      >
        <DeskModalBody>
          <label className="flex flex-col gap-1.5 text-[12px] text-ink2">
            Odd que está na casa agora
            <span className="flex h-10 items-center gap-2 rounded-md border border-line bg-background px-3 focus-within:border-accent">
              <input
                autoFocus
                inputMode="decimal"
                value={input}
                placeholder="0,00"
                onChange={(e) => setInput(e.target.value)}
                onFocus={(e) => e.target.select()}
                className="min-w-0 flex-1 bg-transparent text-[13px] tabular-nums text-foreground outline-none"
              />
              {tip.odd !== null && <span className="shrink-0 text-ink3">na tip era {oddLabel(tip.odd)}</span>}
            </span>
          </label>

          {verdict && (
            <div aria-live="polite" className={cn("rounded-md px-3.5 py-3", verdict.box)}>
              <p className={cn("flex items-center gap-1.5 text-[13px] font-semibold", verdict.text)}>
                <verdict.icon size={15} weight="bold" /> {verdict.title}
              </p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-ink2">{body}</p>
            </div>
          )}

          <dl className="divide-y divide-line text-[13px]">
            <div className="flex justify-between py-2.5">
              <dt className="text-ink3">% da banca</dt>
              <dd className="font-medium tabular-nums">{result && worth ? formatPercent(result.percent / 100, { decimals: 2 }) : "—"}</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-ink3">Apostar</dt>
              <dd className="font-medium tabular-nums">{result && worth && result.stake !== null ? formatMoney(result.stake) : "—"}</dd>
            </div>
          </dl>
          {bankroll === null && worth && <p className="text-[12px] text-ink3">Defina sua banca em Configurações para ver o valor.</p>}
        </DeskModalBody>
        <DeskModalFooter>
          <button type="button" onClick={onDismiss} className={DK_SECONDARY}>
            <X size={14} /> Aposta caiu
          </button>
          <button type="submit" disabled={!worth} className={DK_PRIMARY}>
            <Check size={14} weight="bold" /> {result && worth ? `Usar ${oddLabel(odd)}` : "Usar esta odd"}
          </button>
        </DeskModalFooter>
      </form>
    </DeskModal>
  );
}
