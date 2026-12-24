import { useState } from "react";
import { CaretDown, CaretUp, Check, PencilSimple } from "@phosphor-icons/react";
import { BottomSheet } from "@/components/apostas/BottomSheet";
import { CasaSheet } from "@/components/apostas/CasaSheet";
import { HouseAvatar } from "@/components/ui/house-avatar";
import { Label } from "@/components/ui/label";
import { SheetButton } from "@/components/ui/sheet-parts";
import { useHouses } from "@/hooks/queries/use-houses";
import { useMe } from "@/hooks/queries/use-me";
import { TipAccountsConfirm, TipAccountsFields, TipHouseChoice } from "./tip-planilhar-form";
import { toInput, useTipPlanilhar } from "./use-tip-planilhar";
import { evaluateOdd, parseFairOdd } from "@/lib/odd-calc";
import { formatMoney, formatOdd, houseDisplayName, signColor } from "@/lib/format";
import { TipMarket } from "./TipLegs";
import { cn } from "@/lib/utils";
import type { PlanilharTipDto, TipItem } from "@/api/routes/get-tips";
import type { TipPlanilharInitial } from "./TipCardMobileItem";

// Você volta da casa e responde uma pergunta só: apostou quanto? A stake já
// vem preenchida com a recomendada, então o caminho comum é abrir e confirmar
// — odd e casa ficam atrás do "Odd ou casa diferente?" porque quase nunca mudam.
// Versão mobile; o desktop usa TipPlanilharDialog com os mesmos campos.
export function TipPlanilharSheet({
  tip,
  initial,
  open,
  onOpenChange,
  onConfirm,
  onDismiss,
  busy,
}: {
  tip: TipItem;
  /** Stake e odd vindas do "Odd mudou?". */
  initial?: TipPlanilharInitial;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (overrides: PlanilharTipDto) => void;
  onDismiss: () => void;
  busy: boolean;
}) {
  const houses = useHouses();
  const form = useTipPlanilhar(tip, initial);
  const [casaOpen, setCasaOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { me } = useMe();

  const casa = form.houseOptions[form.houseOption];
  const sugerida = casa?.recommendedStake ?? null;
  const isSugerida = sugerida !== null && Math.abs(form.stakeValue - sugerida) < 0.005;
  const casaNome = houses.find((h) => h.id === form.houseIds[0])?.name ?? casa?.house ?? tip.house ?? null;
  const fair = parseFairOdd(tip.calcLink);
  // Embaixo da odd: ainda vale com a nova odd? Mesma conta do "Odd mudou?".
  const oddVerdict =
    fair !== null && form.oddValue > 1
      ? evaluateOdd({ odd: form.oddValue, fair, tipOdd: tip.odd, limit: tip.limit, bankroll: me?.stake != null ? Number(me.stake) : null })
      : null;
  const oddChanged = tip.odd !== null && Math.abs(form.oddValue - tip.odd) > 0.0001;
  const meta = [casa?.house ? houseDisplayName(casa.house) : tip.house && houseDisplayName(tip.house), tip.odd !== null && `odd ${formatOdd(tip.odd)}`]
    .filter(Boolean)
    .join(" · ");

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Conseguiu apostar?"
      // Sem X: fechar a folha já é "ainda não apostei".
      hideClose
      subtitle={
        <>
          <TipMarket tip={tip} className="text-base text-zinc-300" />
          {meta && <span className="mt-0.5 block text-sm text-zinc-500">{meta}</span>}
        </>
      }
      footer={
        <div className="space-y-2">
          <SheetButton
            disabled={!form.valid || busy}
            onClick={() => (form.split ? setConfirming(true) : onConfirm(form.overrides()))}
          >
            <Check weight="bold" />
            {busy
              ? "Planilhando…"
              : `Planilhar ${form.valid ? formatMoney(form.stakeValue) : ""}${
                  form.split ? ` em ${form.parts.length} contas` : form.partial ? ` na ${form.parts[0]?.name}` : ""
                }`}
          </SheetButton>
          <button
            type="button"
            disabled={busy}
            onClick={onDismiss}
            className="press flex h-12 w-full items-center justify-center text-base font-medium text-danger disabled:opacity-50"
          >
            {form.partial ? "Não peguei nas que faltam" : "Não deu · caiu"}
          </button>
        </div>
      }
    >
      <div className="space-y-4 pb-2">
        <TipHouseChoice form={form} />

        <div className="space-y-2">
          <Label htmlFor="tip-stake" className="text-sm text-zinc-400">Quanto você apostou</Label>
          <div className="flex h-[72px] items-center gap-3 rounded-2xl border border-accent bg-foreground/[0.04] pl-5 pr-3">
            <span className="text-xl text-zinc-500">R$</span>
            <input
              id="tip-stake"
              inputMode="decimal"
              value={form.stake}
              onChange={(e) => form.setStake(e.target.value)}
              onFocus={(e) => e.target.select()}
              className="min-w-0 flex-1 bg-transparent text-[28px] font-bold tabular-nums outline-none"
              placeholder="0,00"
            />
            {/* O rótulo "sugerida" mora dentro do campo; tocar volta ao valor sugerido. */}
            {sugerida !== null && (
              <button
                type="button"
                onClick={() => form.setStake(toInput(sugerida))}
                className={cn(
                  "h-10 shrink-0 rounded-xl px-3.5 text-[15px] transition-colors",
                  isSugerida ? "bg-foreground/[0.08] text-zinc-300" : "bg-accent/15 text-accent-text",
                )}
              >
                {isSugerida ? "sugerida" : `sugerida ${formatMoney(sugerida)}`}
              </button>
            )}
          </div>
          {form.valid && (
            <p className="text-[15px] tabular-nums text-zinc-400">
              Retorno {formatMoney(form.retorno)} · lucro{" "}
              <span className={signColor(form.retorno - form.stakeValue)}>
                {formatMoney(form.retorno - form.stakeValue, { signed: true })}
              </span>
            </p>
          )}
        </div>

        <TipAccountsFields form={form} busy={busy} onPlanOne={(id) => onConfirm(form.overridesFor(id))} />

        {/* Odd e casa diferentes ficam recolhidas: é o caso raro. */}
        <div className="border-y border-foreground/[0.08]">
          <button
            type="button"
            onClick={() => form.setEditing((v) => !v)}
            aria-expanded={form.editing}
            className="flex w-full items-center gap-3 py-4 text-base text-zinc-200"
          >
            <PencilSimple size={20} />
            <span className="flex-1 text-left">Odd ou casa diferente?</span>
            {form.editing ? <CaretUp size={16} /> : <CaretDown size={16} />}
          </button>
          {form.editing && (
            <div className="grid grid-cols-2 gap-3 pb-4">
              <div className="space-y-2">
                <Label htmlFor="tip-odd" className="text-sm text-zinc-400">Odd que pegou</Label>
                <div className="flex h-14 items-center gap-2 rounded-2xl border border-foreground/[0.1] bg-foreground/[0.04] px-4 focus-within:border-accent">
                  <span className="text-lg text-zinc-500">@</span>
                  <input
                    id="tip-odd"
                    inputMode="decimal"
                    value={form.odd}
                    onChange={(e) => form.setOdd(e.target.value)}
                    onFocus={(e) => e.target.select()}
                    className="min-w-0 flex-1 bg-transparent text-lg font-semibold tabular-nums outline-none"
                    placeholder="0,00"
                  />
                </div>
                {oddChanged && tip.odd !== null && (
                  <p
                    className={cn(
                      "text-sm",
                      !oddVerdict ? "text-zinc-500" : oddVerdict.verdict === "ok" ? "text-success" : oddVerdict.verdict === "warn" ? "text-warning" : "text-danger",
                    )}
                  >
                    era {formatOdd(tip.odd)}
                    {oddVerdict && ` · ${oddVerdict.verdict === "ok" ? "ainda vale" : oddVerdict.verdict === "warn" ? "vale pouco" : "não vale mais"}`}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-zinc-400">Casa</Label>
                <button
                  type="button"
                  // A aposta já existe numa casa; o que falta entra nela.
                  disabled={form.partial}
                  onClick={() => setCasaOpen(true)}
                  className="press flex h-14 w-full items-center gap-2.5 rounded-2xl bg-foreground/[0.06] px-3 text-left"
                >
                  {casaNome && <HouseAvatar name={casaNome} size="sm" className="h-8 w-8 rounded-lg" />}
                  <span className="min-w-0 flex-1 truncate text-base font-semibold">{casaNome ? houseDisplayName(casaNome) : "Escolher"}</span>
                  <CaretDown size={14} className="shrink-0 text-zinc-500" />
                </button>
                <p className="text-sm text-zinc-500">{form.houseIds.length ? "outra casa" : "mesma da tip"}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <CasaSheet
        open={casaOpen}
        onOpenChange={setCasaOpen}
        houses={houses}
        houseIds={form.houseIds}
        onChange={form.setHouseIds}
        multiple={false}
      />
      <TipAccountsConfirm
        form={form}
        houseName={casaNome}
        open={confirming}
        onOpenChange={setConfirming}
        busy={busy}
        onConfirm={() => {
          setConfirming(false);
          onConfirm(form.overrides());
        }}
      />
    </BottomSheet>
  );
}
