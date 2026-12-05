import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatMoney, formatOdd, houseDisplayName, signColor } from "@/lib/format";
import { toInput, type TipPlanilharForm } from "./use-tip-planilhar";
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
  const limite = casa?.main ? tip.limit : null;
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
