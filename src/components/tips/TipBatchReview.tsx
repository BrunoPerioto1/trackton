import { useEffect, useState } from "react";
import { Check, Warning } from "@phosphor-icons/react";
import { CheckBox, SheetButton } from "@/components/ui/sheet-parts";
import { cn } from "@/lib/utils";
import { BottomSheet } from "@/components/apostas/BottomSheet";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatMoney, formatOdd, houseDisplayName, parsePtBrNumber, signColor } from "@/lib/format";
import type { TipItem } from "@/api/routes/get-tips";

// Sem stake ou odd o lote recusa a tip (tipPlanilharDefaults): avisa antes,
// em vez de deixar o toast de falha explicar depois.
const incompleta = (tip: TipItem) => !(tip.recommendedStake! > 0) || !(tip.odd! > 1);

function TipBatchList({ tips }: { tips: TipItem[] }) {
  return (
    <ul className="space-y-2">
      {tips.map((tip) => (
        <li key={tip.id} className="flex items-start gap-3 rounded-xl bg-foreground/[0.04] px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold leading-tight">{tip.game ?? "Jogo não identificado"}</p>
            {tip.market && <p className="mt-0.5 truncate text-sm text-zinc-400">{tip.market}</p>}
            <p className="mt-1 text-xs text-zinc-500">
              {tip.house ? houseDisplayName(tip.house) : "Casa não reconhecida"}
              {tip.odd != null && ` · odd ${formatOdd(tip.odd)}`}
            </p>
            {incompleta(tip) && (
              <p className="mt-1.5 flex items-center gap-1 text-xs text-warning">
                <Warning size={13} weight="fill" /> Sem stake ou odd — planilhe esta sozinha
              </p>
            )}
          </div>
          <p className="shrink-0 text-[15px] font-semibold tabular-nums">
            {tip.recommendedStake !== null ? formatMoney(tip.recommendedStake) : "—"}
          </p>
        </li>
      ))}
    </ul>
  );
}

const toInput = (v: number | null) => (v ?? 0).toFixed(2).replace(".", ",");

/**
 * Celular: a stake de cada tip vira um campo na própria linha, e cada linha tem
 * a caixa marcada — desmarcar tira a que não deu, e o botão recalcula.
 */
function TipBatchSheet({
  tips,
  onOpenChange,
  onConfirm,
}: {
  tips: TipItem[] | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: (tips: TipItem[]) => void;
}) {
  const list = tips ?? [];
  const [stakes, setStakes] = useState<Record<number, string>>({});
  const [off, setOff] = useState<Set<number>>(new Set());
  useEffect(() => {
    setStakes(Object.fromEntries((tips ?? []).map((t) => [t.id, toInput(t.recommendedStake)])));
    setOff(new Set());
  }, [tips]);

  const stakeOf = (t: TipItem) => parsePtBrNumber(stakes[t.id] ?? toInput(t.recommendedStake));
  const chosen = list.filter((t) => !off.has(t.id));
  const total = chosen.reduce((sum, t) => sum + (stakeOf(t) || 0), 0);
  const retorno = chosen.reduce((sum, t) => sum + (stakeOf(t) || 0) * (t.odd ?? 0), 0);
  const valid = chosen.length > 0 && chosen.every((t) => stakeOf(t) > 0 && (t.odd ?? 0) > 1);

  return (
    <BottomSheet
      open={tips !== null}
      onOpenChange={onOpenChange}
      title={`Conseguiu apostar ${list.length === 1 ? "nela" : `nas ${list.length}`}?`}
      subtitle="Confira a stake de cada uma. Desmarque a que não deu."
      footer={
        <SheetButton disabled={!valid} onClick={() => onConfirm(chosen.map((t) => ({ ...t, stakeOverride: stakeOf(t) })))}>
          <Check weight="bold" />
          Planilhar {chosen.length} · {formatMoney(total)}
        </SheetButton>
      }
    >
      <div className="space-y-4 pb-2">
        <ul className="overflow-hidden rounded-2xl bg-foreground/[0.045] divide-y divide-foreground/[0.06]">
          {list.map((tip) => {
            const on = !off.has(tip.id);
            return (
              <li key={tip.id} className={cn("flex items-center gap-3.5 px-4 py-4", !on && "opacity-50")}>
                <button
                  type="button"
                  aria-label={on ? "Desmarcar" : "Marcar"}
                  onClick={() => setOff((prev) => { const next = new Set(prev); if (next.has(tip.id)) next.delete(tip.id); else next.add(tip.id); return next; })}
                >
                  <CheckBox checked={on} />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="text-base font-semibold leading-snug">{tip.game ?? "Jogo não identificado"}</p>
                  {tip.market && <p className="text-sm leading-snug text-zinc-400">{tip.market}</p>}
                  <p className="mt-0.5 text-sm text-zinc-500">
                    {[tip.house ? houseDisplayName(tip.house) : null, tip.odd != null ? `odd ${formatOdd(tip.odd)}` : null].filter(Boolean).join(" · ")}
                  </p>
                  {incompleta(tip) && on && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-warning">
                      <Warning size={13} weight="fill" /> Sem odd: planilhe esta sozinha
                    </p>
                  )}
                </div>
                <label className="flex h-14 w-[124px] shrink-0 items-center gap-1.5 rounded-xl border border-foreground/[0.12] bg-background/60 px-3 focus-within:border-accent">
                  <span className="text-sm text-zinc-500">R$</span>
                  <input
                    inputMode="decimal"
                    value={stakes[tip.id] ?? ""}
                    disabled={!on}
                    onChange={(e) => setStakes((prev) => ({ ...prev, [tip.id]: e.target.value }))}
                    onFocus={(e) => e.target.select()}
                    className="min-w-0 flex-1 bg-transparent text-lg font-semibold tabular-nums outline-none"
                    aria-label={`Stake de ${tip.game ?? "tip"}`}
                  />
                </label>
              </li>
            );
          })}
        </ul>
        {chosen.length > 0 && (
          <p className="px-1 text-[15px] tabular-nums text-zinc-400">
            Retorno {formatMoney(retorno)} · lucro{" "}
            <span className={signColor(retorno - total)}>{formatMoney(retorno - total, { signed: true })}</span>
          </p>
        )}
      </div>
    </BottomSheet>
  );
}

// Revisão do "Apostei" em lote: cada tip vai com a stake sugerida, a odd e a
// casa do sinal. No celular é sheet, como o resto do fluxo de planilhar.
export function TipBatchReview({
  tips,
  isMobile,
  onOpenChange,
  onConfirm,
}: {
  tips: TipItem[] | null;
  isMobile: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (tips: TipItem[]) => void;
}) {
  const list = tips ?? [];
  const total = list.reduce((sum, tip) => sum + (tip.recommendedStake ?? 0), 0);
  const title = `Apostei em ${list.length} ${list.length === 1 ? "tip" : "tips"}`;
  const hint = "Cada uma vai para Apostas com a stake, a odd e a casa abaixo.";

  const confirm = (
    <Button
      size="lg"
      className="h-12 w-full border-transparent bg-success-solid text-base text-white hover:bg-success-solid/90"
      disabled={list.length === 0}
      onClick={() => onConfirm(list)}
    >
      <Check size={16} weight="bold" />
      Planilhar {formatMoney(total)}
    </Button>
  );

  const totalRow = (
    <div className="flex items-baseline justify-between border-t border-border pt-3 text-sm">
      <span className="text-zinc-400">Stake total</span>
      <span className="text-base font-semibold tabular-nums">{formatMoney(total)}</span>
    </div>
  );

  if (isMobile) return <TipBatchSheet tips={tips} onOpenChange={onOpenChange} onConfirm={onConfirm} />;

  return (
    <Dialog open={tips !== null} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby="batch-description" className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <p id="batch-description" className="text-sm text-zinc-400">{hint}</p>
        </DialogHeader>
        <div className="max-h-[50dvh] overflow-y-auto">
          <TipBatchList tips={list} />
        </div>
        {totalRow}
        {confirm}
      </DialogContent>
    </Dialog>
  );
}
