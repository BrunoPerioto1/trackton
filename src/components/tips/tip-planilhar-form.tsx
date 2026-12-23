import { CheckCircle } from "@phosphor-icons/react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatMoney, formatOdd, houseDisplayName, signColor } from "@/lib/format";
import { toInput, type TipPlanilharForm } from "./use-tip-planilhar";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { cn } from "@/lib/utils";
import type { TipItem } from "@/api/routes/get-tips";

const chipClass =
  "h-10 shrink-0 rounded-lg border border-border px-3 text-sm text-zinc-300 transition-colors hover:bg-foreground/[0.07]";

export function TipContextLine({ tip }: { tip: TipItem }) {
  const meta = [tip.house && houseDisplayName(tip.house), tip.odd !== null && `odd ${formatOdd(tip.odd)}`].filter(Boolean).join(" · ");
  return (
    <div className="space-y-0.5">
      {tip.market && <p className="text-sm text-zinc-400">{tip.market}</p>}
      {meta && <p className="text-xs text-zinc-500">{meta}</p>}
    </div>
  );
}

// "Onde você apostou?": só aparece quando a tip vale em mais de uma casa. Cada
// opção traz a odd e a stake dela; tocar preenche os campos de baixo. A casa
// recusada no Perfil continua na lista (a pessoa pode ter pego mesmo assim),
// só começa desmarcada e avisa.
export function TipHouseChoice({ form }: { form: TipPlanilharForm }) {
  if (form.houseOptions.length < 2) return null;
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium uppercase tracking-wider text-muted">Onde você apostou?</p>
      <div role="radiogroup" className="grid grid-cols-2 gap-2">
        {form.houseOptions.map((option, i) => {
          const selected = form.houseOption === i;
          return (
            <button
              key={`${option.houseId ?? "tip"}-${i}`}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => form.pickHouse(i)}
              className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                selected
                  ? "border-success/60 bg-success/10"
                  : "border-border hover:bg-foreground/[0.07]"
              }`}
            >
              <span className="block truncate text-sm font-medium text-zinc-100">
                {option.house ? houseDisplayName(option.house) : "Casa da tip"}
              </span>
              <span className="block text-xs tabular-nums text-zinc-400">
                {[
                  option.odd !== null && `odd ${formatOdd(option.odd)}`,
                  option.recommendedStake !== null && formatMoney(option.recommendedStake),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
              {option.refused && <span className="block text-xs text-danger">Você recusou</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Stake + atalhos + linha de retorno. O campo de odd entra junto porque só
// aparece no modo "Editar", que os dois invólucros ligam do mesmo jeito; a
// casa fica de fora — no mobile é sheet com busca, no desktop é um select.
export function TipStakeFields({
  tip,
  form,
}: {
  tip: TipItem;
  form: TipPlanilharForm;
}) {
  // Sugerida e limite são da casa escolhida: o 🚦 do canal é só da principal.
  const casa = form.houseOptions[form.houseOption];
  const sugerida = casa?.recommendedStake ?? null;
  // Múltiplas contas: o 🚦 vale em cada conta marcada.
  const contas = form.multi ? form.chosenCount : 1;
  const limite = casa?.main && tip.limit !== null ? tip.limit * contas : null;
  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="tip-stake" className="text-xs font-medium uppercase tracking-wider text-muted">
          Stake apostada
        </Label>
        <div className="relative">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base text-zinc-500">
            R$
          </span>
          <Input
            id="tip-stake"
            inputMode="decimal"
            value={form.stake}
            onChange={(e) => form.setStake(e.target.value)}
            className="h-14 rounded-xl pl-12 text-2xl font-semibold tabular-nums"
            placeholder="0,00"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {sugerida !== null && (
            <button
              type="button"
              className={chipClass}
              onClick={() => form.setStake(toInput(sugerida))}
            >
              Sugerida <span className="text-zinc-500">{formatMoney(sugerida)}</span>
            </button>
          )}
          {limite !== null && (
            <button
              type="button"
              className={chipClass}
              onClick={() => form.setStake(toInput(limite))}
            >
              Limite <span className="text-zinc-500">{formatMoney(limite)}</span>
              {contas > 1 && tip.limit !== null && (
                <span className="text-zinc-500"> · {contas} × {formatMoney(tip.limit)}</span>
              )}
            </button>
          )}
        </div>
      </div>

      {form.valid && (
        <p className="text-sm tabular-nums text-zinc-400">
          Retorno {formatMoney(form.retorno)} · lucro{" "}
          <span className={signColor(form.retorno - form.stakeValue)}>{formatMoney(form.retorno - form.stakeValue, { signed: true })}</span>
        </p>
      )}
    </>
  );
}

export function TipOddField({ form }: { form: TipPlanilharForm }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor="tip-odd" className="text-xs font-medium uppercase tracking-wider text-muted">Odd</Label>
      <Input
        id="tip-odd"
        inputMode="decimal"
        value={form.odd}
        onChange={(e) => form.setOdd(e.target.value)}
        placeholder="0,00"
      />
    </div>
  );
}

const NUMERO = "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent/15 text-[13px] font-semibold tabular-nums text-accent-text";

// "Em quais contas?" + a divisão. Só aparece com 2+ contas ativas na casa
// escolhida; conta única segue igual a antes. A divisão mostra só as contas
// que a stake precisa (cabendo no limite, uma). O "Planilhar" da linha grava só
// aquela conta e deixa as outras pendentes na tip.
export function TipAccountsFields({
  form,
  tip,
  onPlanOne,
  busy,
  stacked = false,
}: {
  form: TipPlanilharForm;
  tip: TipItem;
  onPlanOne: (accountId: number) => void;
  busy: boolean;
  /** Painel estreito: o nome da conta ganha a linha de cima. */
  stacked?: boolean;
}) {
  if (!form.multi) return null;
  // O 🚦 do canal é só da casa principal, como no atalho de Limite.
  const limite = form.houseOptions[form.houseOption]?.main ? tip.limit : null;
  return (
    <div className="space-y-2">
      {!form.partial && <p className="text-xs font-medium uppercase tracking-wider text-muted">Em quais contas?</p>}
      {!form.partial && limite !== null && (
        <p className="text-sm tabular-nums text-zinc-400">
          Limite {formatMoney(limite)} por conta · a próxima conta só entra no que passar disso
        </p>
      )}
      <div className={cn("flex flex-wrap gap-2", form.partial && "hidden")}>
        {form.activeAccounts.map((a) => {
          const on = form.accountIds.includes(a.id);
          return (
            <button
              key={a.id}
              type="button"
              aria-pressed={on}
              onClick={() => form.toggleAccount(a.id)}
              className={cn(
                "h-11 rounded-xl border px-4 text-[15px] font-medium transition-colors",
                on ? "border-accent/60 bg-accent/15 text-foreground" : "border-border text-zinc-500 hover:bg-foreground/[0.07]",
              )}
            >
              {a.name}
            </button>
          );
        })}
      </div>
      <div className="overflow-hidden rounded-xl border border-border">
        <div className="flex items-center justify-between bg-foreground/[0.02] px-3.5 py-1.5">
          <span className="text-xs font-medium uppercase tracking-wider text-muted">{form.partial ? "Contas" : "Divisão"}</span>
          {form.customSplit && !form.partial && (
            <button type="button" onClick={form.resetSplit} className="h-9 text-[13px] text-accent-text">
              Refazer pelo limite
            </button>
          )}
        </div>
        {form.done.map((a) => (
          <div key={a.accountId} className="flex items-center gap-2 border-t border-border px-3.5 py-3 text-sm">
            <CheckCircle size={18} weight="fill" className="shrink-0 text-success" />
            <span className="min-w-0 flex-1 truncate text-zinc-400">{a.name} já planilhada</span>
            <span className="tabular-nums text-zinc-400">{formatMoney(a.stake)}</span>
          </div>
        ))}
        {form.parts.map((p) => (
          <div key={p.accountId} className={cn("flex items-center gap-3 border-t border-border px-3.5 py-1.5", stacked && form.split && "flex-wrap gap-y-1 py-2.5")}>
            <label htmlFor={`parte-${p.accountId}`} className={cn("min-w-0 flex-1 truncate text-sm text-zinc-300", stacked && form.split && "basis-full")}>
              {p.name}
            </label>
            <span className="text-sm text-zinc-500">R$</span>
            <input
              id={`parte-${p.accountId}`}
              inputMode="decimal"
              value={toInput(p.stake)}
              onChange={(e) => form.setAccountStake(p.accountId, e.target.value)}
              onFocus={(e) => e.target.select()}
              className="h-10 w-24 rounded-lg border border-border bg-background px-2 text-right text-sm font-semibold tabular-nums"
            />
            {form.split && (
              <button
                type="button"
                disabled={!form.valid || busy}
                onClick={() => onPlanOne(p.accountId)}
                aria-label={`Planilhar só ${p.name}`}
                className="press h-10 shrink-0 rounded-lg bg-success/15 px-3 text-sm font-semibold text-success disabled:opacity-50"
              >
                Planilhar
              </button>
            )}
          </div>
        ))}
      </div>
      {form.split && <p className="text-sm text-zinc-500">Planilhe uma de cada vez: as outras ficam pendentes na tip.</p>}
    </div>
  );
}

// Modal de confirmação antes de gravar: conta por conta, o total e o retorno.
export function TipAccountsConfirm({
  form,
  houseName,
  open,
  onOpenChange,
  onConfirm,
  busy,
}: {
  form: TipPlanilharForm;
  houseName: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  busy: boolean;
}) {
  const n = form.parts.length;
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Confirmar em ${n} ${n === 1 ? "conta" : "contas"}?`}
      description={`A aposta${houseName ? ` na ${houseDisplayName(houseName)}` : ""} é registrada com o total e a parte de cada conta.`}
      confirmLabel={busy ? "Planilhando…" : `Registrar ${formatMoney(form.stakeValue)}`}
      pending={busy}
      onConfirm={onConfirm}
    >
      <div className="overflow-hidden rounded-xl border border-border text-left">
        {form.parts.map((p, i) => (
          <div key={p.accountId} className={cn("flex items-center gap-3 px-3.5 py-2.5", i > 0 && "border-t border-border")}>
            <span className={NUMERO} aria-hidden="true">{i + 1}</span>
            <span className="min-w-0 flex-1 truncate text-sm">{p.name}</span>
            <span className="text-sm font-semibold tabular-nums">{formatMoney(p.stake)}</span>
          </div>
        ))}
        <div className="flex items-center justify-between border-t border-border bg-foreground/[0.03] px-3.5 py-2.5">
          <span className="text-xs font-medium uppercase tracking-wider text-muted">Total</span>
          <span className="text-base font-bold tabular-nums">{formatMoney(form.stakeValue)}</span>
        </div>
      </div>
      <p className="mt-2 text-left text-sm tabular-nums text-zinc-400">
        Retorno {formatMoney(form.retorno)} · lucro{" "}
        <span className={signColor(form.retorno - form.stakeValue)}>
          {formatMoney(form.retorno - form.stakeValue, { signed: true })}
        </span>
      </p>
    </ConfirmDialog>
  );
}
