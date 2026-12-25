import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowCounterClockwise, ArrowSquareOut, Calculator, CaretDown, Check, Clock, X } from "@phosphor-icons/react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DK_PRIMARY, DK_SECONDARY } from "@/components/desktop/styles";
import { useHouses } from "@/hooks/queries/use-houses";
import { formatMoney, formatPercent, formatTime, houseDisplayName, signColor } from "@/lib/format";
import { parseFairOdd } from "@/lib/odd-calc";
import { compactStartLabel, tipTiming } from "@/lib/tip-schedule";
import { cn } from "@/lib/utils";
import type { PlanilharTipDto, TipItem } from "@/api/routes/get-tips";
import { TipAccountsConfirm, TipAccountsFields, TipHouseChoice } from "../tip-planilhar-form";
import { toInput, useTipPlanilhar } from "../use-tip-planilhar";
import { shortLegs } from "@/lib/bet-legs";
import { TipLegRows, TipMarket, tipTitle } from "../TipLegs";
import { TipOverloadNote } from "../TipOverloadNote";
import { TipOddDialog } from "./TipOddDialog";

export interface TipPanelActions {
  onPlanilhar: (tip: TipItem, overrides: PlanilharTipDto) => void;
  onDismiss: (tip: TipItem) => void;
  onUndismiss: (tip: TipItem) => void;
  /** Apaga a aposta da tip e devolve ela pra fila (a tela confirma antes). */
  onUnplan: (tip: TipItem) => void;
  /** Planilhar é do Pro: devolve false (e avisa) no Grátis. */
  canPlanilhar: () => boolean;
}

const CONTROL = "flex h-10 items-center gap-2 rounded-md border border-line bg-background px-3 text-[13px] focus-within:border-accent";

/** Formulário direto no painel: o clique em "Planilhar" é a confirmação. */
function PlanilharForm({ tip, onPlanilhar, onDismiss, canPlanilhar }: { tip: TipItem } & Omit<TipPanelActions, "onUndismiss" | "onUnplan">) {
  const houses = useHouses();
  const form = useTipPlanilhar(tip);
  const [confirming, setConfirming] = useState(false);
  const [calcOpen, setCalcOpen] = useState(false);
  const fair = parseFairOdd(tip.calcLink);
  const option = form.houseOptions[form.houseOption];
  const houseId = form.houseIds[0] ?? option?.houseId ?? null;
  const houseName = houses.find((h) => h.id === houseId)?.name ?? option?.house ?? tip.house ?? null;
  const started = tipTiming(tip.eventStartAt).tone;
  const late = started === "live" || started === "old";
  const limit = option?.main && tip.limit !== null ? tip.limit * (form.multi ? form.chosenCount : 1) : null;
  const profit = form.retorno - form.stakeValue;

  const submit = () => {
    if (!canPlanilhar()) return;
    // Mais de uma conta: confirma conta por conta antes de gravar.
    if (form.split) setConfirming(true);
    else onPlanilhar(tip, form.overrides());
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (form.valid) submit();
      }}
      className="mt-4 flex flex-col gap-3.5"
    >
      <TipHouseChoice form={form} />

      <div className="grid grid-cols-2 gap-3">
        <label className="flex min-w-0 flex-col gap-1.5 text-[12px] text-ink2">
          Odd que você pegou
          <span className={CONTROL}>
            <input inputMode="decimal" value={form.odd} placeholder="0,00" onChange={(e) => form.setOdd(e.target.value)} className="min-w-0 flex-1 bg-transparent tabular-nums text-foreground outline-none" />
          </span>
        </label>
        <label className="flex min-w-0 flex-col gap-1.5 text-[12px] text-ink2">
          {form.partial ? "Falta apostar" : "Valor"}
          <span className={CONTROL}>
            <span className="text-ink3">R$</span>
            <input inputMode="decimal" value={form.stake} placeholder="0,00" onChange={(e) => form.setStake(e.target.value)} className="min-w-0 flex-1 bg-transparent tabular-nums text-foreground outline-none" />
            {tip.percent !== null && <span className="shrink-0 text-ink3">{formatPercent(tip.percent / 100, { decimals: 2, minDecimals: 0 })}</span>}
          </span>
        </label>
      </div>

      {/* Atalhos só quando fazem diferença: valor mexido ou tip com limite. */}
      {((option?.recommendedStake != null && form.stakeValue !== option.recommendedStake) || limit !== null) && (
        <div className="-mt-1 flex flex-wrap gap-2 text-[12px]">
          {option?.recommendedStake != null && (
            <button type="button" onClick={() => form.setStake(toInput(option.recommendedStake))} className="rounded-md border border-line px-2 py-1 text-ink2 hover:bg-surface2">
              Sugerida {formatMoney(option.recommendedStake)}
            </button>
          )}
          {limit !== null && (
            <button type="button" onClick={() => form.setStake(toInput(limit))} className="rounded-md border border-line px-2 py-1 text-ink2 hover:bg-surface2">
              Limite {formatMoney(limit)}
            </button>
          )}
        </div>
      )}

      <label className="flex flex-col gap-1.5 text-[12px] text-ink2">
        Casa
        {/* Já planilhada em parte: o que falta entra na casa da aposta. */}
        <Select disabled={form.partial} value={houseId?.toString() ?? ""} onValueChange={(v) => form.setHouseIds([Number(v)])}>
          <SelectTrigger className="h-10 min-h-10 rounded-md border-line bg-background text-[13px] sm:min-h-10 sm:text-[13px]">
            <SelectValue placeholder={tip.house ? houseDisplayName(tip.house) : "Escolha"} />
          </SelectTrigger>
          <SelectContent>
            {houses.map((h) => (
              <SelectItem key={h.id} value={h.id.toString()}>{h.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </label>

      <TipAccountsFields
        form={form}
        busy={false}
        stacked
        onPlanOne={(accountId) => {
          if (canPlanilhar()) onPlanilhar(tip, form.overridesFor(accountId));
        }}
      />

      {(fair !== null || tip.calcLink) && (
        <div className="flex items-center justify-between gap-3 text-[13px]">
          <span className="text-ink3">A odd mudou?</span>
          {fair !== null ? (
            <button type="button" onClick={() => setCalcOpen(true)} className="flex items-center gap-1.5 font-medium text-accent-text hover:underline">
              <Calculator size={14} /> Ver se ainda vale
            </button>
          ) : (
            <a href={tip.calcLink!} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 font-medium text-accent-text hover:underline">
              <Calculator size={14} /> Calcular odd justa
            </a>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 text-[13px]">
        <span className="text-ink3">Lucro se ganhar</span>
        <span className={cn("text-[15px] font-semibold tabular-nums", form.valid ? signColor(profit) : "text-ink3")}>
          {form.valid ? formatMoney(profit, { signed: true }) : "—"}
        </span>
      </div>

      <div className="flex gap-2">
        {tip.link && (
          // noreferrer junto do _blank: sem ele a aba da casa recebe window.opener.
          <a href={tip.link} target="_blank" rel="noopener noreferrer" className={cn(DK_SECONDARY, "min-w-0 flex-1 px-2")}>
            <ArrowSquareOut size={14} className="shrink-0" />
            <span className="truncate">Abrir na {tip.house ? houseDisplayName(tip.house) : "casa"}</span>
          </a>
        )}
        <button type="button" onClick={() => onDismiss(tip)} className={cn(DK_SECONDARY, "flex-1")}>
          <X size={14} /> {form.partial ? "Não peguei" : "Aposta caiu"}
        </button>
      </div>
      <button type="submit" disabled={!form.valid} className={cn(DK_PRIMARY, "h-10 w-full justify-center")}>
        <Check size={14} weight="bold" />
        {form.split ? `Planilhar em ${form.parts.length} contas` : form.partial ? `Planilhar na ${form.parts[0]?.name ?? "conta"}` : late ? "Já apostei, planilhar" : "Planilhar"}
      </button>

      <TipAccountsConfirm
        form={form}
        houseName={houseName}
        open={confirming}
        onOpenChange={setConfirming}
        busy={false}
        onConfirm={() => {
          setConfirming(false);
          onPlanilhar(tip, form.overrides());
        }}
      />
      {calcOpen && fair !== null && (
        <TipOddDialog
          tip={tip}
          fair={fair}
          onClose={() => setCalcOpen(false)}
          onUse={({ stake, odd }) => {
            form.setOdd(toInput(odd));
            if (stake !== null) form.setStake(toInput(stake));
            setCalcOpen(false);
          }}
          onDismiss={() => {
            setCalcOpen(false);
            onDismiss(tip);
          }}
        />
      )}
    </form>
  );
}

const planned = (accounts: TipItem["accounts"]) =>
  accounts?.length
    ? ` ${formatMoney(accounts.reduce((sum, a) => sum + a.stake, 0))} ${accounts.length > 1 ? `em ${accounts.length} contas` : `na ${accounts[0].name}`}`
    : "";

const MESSAGE_OPEN_KEY = "tip_message_open";

function readMessageOpen(): boolean {
  try {
    return localStorage.getItem(MESSAGE_OPEN_KEY) === "1";
  } catch {
    return false;
  }
}

/** Texto original do canal: começa recolhido e lembra a escolha entre as tips. */
function ChannelMessage({ tip }: { tip: TipItem }) {
  const [open, setOpen] = useState(readMessageOpen);
  const toggle = () => {
    setOpen(!open);
    try {
      localStorage.setItem(MESSAGE_OPEN_KEY, open ? "0" : "1");
    } catch {
      // sem storage a escolha vale só nesta tip
    }
  };
  return (
    <div className="mt-5 border-t border-line pt-2">
      <button type="button" aria-expanded={open} onClick={toggle} className="flex h-9 w-full items-center justify-between gap-3 text-left text-[12px] tabular-nums text-ink3 transition-colors hover:text-foreground">
        Mensagem do canal · {formatTime(tip.createdAt)}
        <CaretDown size={13} className={cn("shrink-0 transition-transform", open && "rotate-180")} />
      </button>
      {open && <p className="mt-1 whitespace-pre-wrap break-words text-[13px] leading-relaxed text-ink2">{tip.text}</p>}
    </div>
  );
}

export function TipPanel({ tip, now, ...actions }: { tip: TipItem; now: Date } & TipPanelActions) {
  const relative = tip.eventStartAt ? compactStartLabel(tip.eventStartAt, now) : null;
  const timing = tipTiming(tip.eventStartAt, now);
  const pending = tip.status === "pending";
  const late = pending && (timing.tone === "live" || timing.tone === "old");
  return (
    <div className="p-6">
      <div className="flex items-baseline justify-between gap-3 text-[12px]">
        <p className="min-w-0 truncate tabular-nums text-ink3">
          {tipTitle(tip)}
          {tip.eventStartAt && ` · ${formatTime(tip.eventStartAt)}`}
        </p>
        {pending && relative && !late && (
          <span className={cn("shrink-0 font-semibold", timing.tone === "soon" ? "text-warning" : "text-ink2")}>{relative}</span>
        )}
      </div>

      {late && (
        <div className="mt-3 flex gap-2.5 rounded-md bg-warn-soft px-3.5 py-3">
          <Clock size={15} className="mt-0.5 shrink-0 text-warning" />
          <div>
            <p className="text-[13px] font-semibold text-warning">{timing.headline}</p>
            <p className="mt-0.5 text-[12px] leading-relaxed text-ink2">A odd provavelmente já mudou. Confira antes.</p>
          </div>
        </div>
      )}

      {shortLegs(tip) ? (
        <TipMarket tip={tip} className="mt-4" />
      ) : (
        <h2 className="mt-4 text-[18px] font-semibold leading-snug">{tip.market ?? "Mercado não identificado"}</h2>
      )}

      {tip.overload ? (
        <TipOverloadNote overload={tip.overload} className="mt-3 rounded-md px-3 py-2.5 [&_div]:text-[13px]" />
      ) : (
        tip.isAviso && <p className="mt-3 rounded-md bg-warn-soft px-3 py-2.5 text-[12px] text-warning">Sobrecarga: confira a odd na casa antes de apostar.</p>
      )}

      {pending ? (
        <PlanilharForm tip={tip} {...actions} />
      ) : tip.status === "caiu" ? (
        <button type="button" onClick={() => actions.onUndismiss(tip)} className={cn(DK_SECONDARY, "mt-4 h-10 w-full")}>
          <ArrowCounterClockwise size={14} /> Devolver para a fila
        </button>
      ) : (
        <div className="mt-4 flex flex-col gap-2 text-[13px] text-ink2">
          <p>Já planilhada{planned(tip.accounts)}: o resultado fica em Apostas.</p>
          {tip.betId && (
            <Link to={`/bets?aposta=${tip.betId}`} className={cn(DK_SECONDARY, "h-10 w-full")}>Ver aposta</Link>
          )}
          <button type="button" onClick={() => actions.onUnplan(tip)} className={cn(DK_SECONDARY, "h-10 w-full")}>
            <ArrowCounterClockwise size={14} /> Despanilhar
          </button>
        </div>
      )}

      <ChannelMessage tip={tip} />
    </div>
  );
}

export function TipSelectionPanel({ tips }: { tips: TipItem[] }) {
  const stake = tips.reduce((sum, t) => sum + (t.recommendedStake ?? 0), 0);
  const profit = tips.reduce((sum, t) => sum + (t.recommendedStake ?? 0) * Math.max((t.odd ?? 1) - 1, 0), 0);
  return (
    <div className="p-6">
      <h2 className="text-[18px] font-semibold">{tips.length} {tips.length === 1 ? "selecionada" : "selecionadas"}</h2>
      <p className="mt-1 text-[13px] text-ink3">Confira antes de planilhar</p>
      <dl className="mt-4 divide-y divide-line text-[13px]">
        <div className="flex justify-between py-2.5">
          <dt className="text-ink3">Valor total</dt>
          <dd className="font-medium tabular-nums">{formatMoney(stake)}</dd>
        </div>
        <div className="flex justify-between py-2.5">
          <dt className="text-ink3">Se todas ganharem</dt>
          <dd className="font-medium tabular-nums text-success">{formatMoney(profit, { signed: true })}</dd>
        </div>
      </dl>
      <ul className="mt-4 max-h-[40vh] divide-y divide-line overflow-y-auto border-y border-line">
        {tips.map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0">
              {shortLegs(t) ? <TipLegRows tip={t} /> : <p className="truncate text-[13px] font-medium">{t.market ?? t.game ?? "Tip"}</p>}
              <p className="truncate text-[12px] tabular-nums text-ink3">
                {t.house ? houseDisplayName(t.house) : "Casa não reconhecida"}
                {t.odd != null && ` · odd ${t.odd.toFixed(2).replace(".", ",")}`}
              </p>
              {/* Sem stake ou odd o lote recusa a tip. */}
              {!((t.recommendedStake ?? 0) > 0 && (t.odd ?? 0) > 1) && <p className="text-[12px] text-warning">Sem valor ou odd: planilhe esta sozinha</p>}
            </div>
            <span className="shrink-0 text-[12px] tabular-nums text-ink2">{t.recommendedStake !== null ? formatMoney(t.recommendedStake, { cents: "auto" }) : "—"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
