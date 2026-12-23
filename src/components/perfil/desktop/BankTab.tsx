import { useEffect, useMemo, useState } from "react";
import { MagnifyingGlass, Plus, X } from "@phosphor-icons/react";
import type { MeResponse, RefusedHouseMode } from "@/api/routes/get-me";
import { patchMe } from "@/api/routes/patch-me";
import { useHouses } from "@/hooks/queries/use-houses";
import { useMe } from "@/hooks/queries/use-me";
import { toPtBr, usePreferencesForm } from "@/hooks/use-preferences-form";
import { actionToast } from "@/lib/action-toast";
import { getErrorMessage } from "@/lib/api-error";
import { DEFAULT_STALE_BET_DAYS } from "@/lib/house-activity";
import { formatMoney, houseDisplayName, parsePtBrNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Card, FIELD, Row, SaveBar, Switch } from "./parts";

const MODES = [
  { value: "warn", label: "Avisar" },
  { value: "skip", label: "Não enviar" },
] as const;
const MAX_RESULTS = 6;

function Field({ label, prefix, suffix, hint, error, ...input }: {
  label: string; prefix?: string; suffix?: string; hint: string; error: string | null;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5 text-[12px] text-ink2">
      {label}
      <span className={cn(FIELD, "flex items-center gap-1.5 focus-within:border-accent", error && "border-danger")}>
        {prefix && <span>{prefix}</span>}
        <input {...input} className="min-w-0 flex-1 bg-transparent tabular-nums outline-none" />
        {suffix && <span className="shrink-0 text-[12px] text-ink3">{suffix}</span>}
      </span>
      <span className={error ? "text-danger" : "text-ink3"}>{error ?? hint}</span>
    </label>
  );
}

function useSaver(onSaved: (me: MeResponse) => void) {
  const [saving, setSaving] = useState(false);
  const save = async (params: Parameters<typeof patchMe>[0]) => {
    setSaving(true);
    try {
      onSaved(await patchMe(params));
      return true;
    } catch (err) {
      actionToast.error({ description: getErrorMessage(err, "Não foi possível salvar.") });
      return false;
    } finally {
      setSaving(false);
    }
  };
  return { saving, save };
}

/** Casas que o usuário não aposta. Cada toque salva na hora. */
function RefusedHouses({ me, onSaved }: { me: MeResponse; onSaved: (me: MeResponse) => void }) {
  const houses = useHouses();
  const { saving, save } = useSaver(onSaved);
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");

  const refused = useMemo(() => new Set(me.refusedHouseIds ?? []), [me.refusedHouseIds]);
  const skipped = useMemo(() => new Set(me.refusedHouseSkipIds ?? []), [me.refusedHouseSkipIds]);
  const list = houses.filter((h) => refused.has(h.id)).sort((a, b) => a.name.localeCompare(b.name));
  const q = query.trim().toLowerCase();
  const results = houses
    .filter((h) => !refused.has(h.id) && h.name.toLowerCase().includes(q))
    .sort((a, b) => Number(b.name.toLowerCase().startsWith(q)) - Number(a.name.toLowerCase().startsWith(q)) || a.name.localeCompare(b.name))
    .slice(0, MAX_RESULTS);

  // Uma chamada só com as duas listas: o skip nunca fica com casa fora das recusadas.
  const setHouse = (id: number, next: RefusedHouseMode | null) => {
    const ids = new Set(refused);
    const skip = new Set([...skipped].filter((x) => refused.has(x)));
    ids.delete(id);
    skip.delete(id);
    if (next) ids.add(id);
    if (next === "skip") skip.add(id);
    void save({ refusedHouseIds: [...ids], refusedHouseSkipIds: [...skip] });
  };

  return (
    <>
      {list.length === 0 && <p className="text-[13px] text-ink3">Nenhuma casa recusada.</p>}
      {list.map((h) => {
        const mode: RefusedHouseMode = skipped.has(h.id) ? "skip" : "warn";
        const name = houseDisplayName(h.name);
        return (
          <Row key={h.id} title={name} sub={mode === "warn" ? "A tip chega com aviso" : "A tip nem chega"}>
            <div role="radiogroup" aria-label={`Tip da ${name}`} className="flex gap-1 rounded-lg border border-line p-0.5">
              {MODES.map((m) => (
                <button key={m.value} type="button" role="radio" aria-checked={mode === m.value} disabled={saving} onClick={() => setHouse(h.id, m.value)} className={cn("h-7 rounded-md px-3 text-[13px]", mode === m.value ? "bg-surface2 font-medium" : "text-ink3 hover:text-foreground")}>
                  {m.label}
                </button>
              ))}
            </div>
            <button type="button" disabled={saving} onClick={() => setHouse(h.id, null)} aria-label={`Tirar ${name} das recusadas`} className="grid size-8 place-items-center rounded-lg text-ink3 hover:bg-surface2 hover:text-danger">
              <X size={14} />
            </button>
          </Row>
        );
      })}

      {adding ? (
        <div className="mt-3 rounded-lg border border-line">
          <label className="flex h-10 items-center gap-2 px-3">
            <MagnifyingGlass size={14} className="text-ink3" />
            <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setAdding(false)} placeholder="Buscar casa para recusar" aria-label="Buscar casa para recusar" className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-ink3" />
            <button type="button" onClick={() => { setAdding(false); setQuery(""); }} aria-label="Fechar busca" className="text-ink3 hover:text-foreground"><X size={14} /></button>
          </label>
          <ul className="border-t border-line">
            {results.map((h) => (
              <li key={h.id}>
                <button type="button" disabled={saving} onClick={() => { setHouse(h.id, "warn"); setAdding(false); setQuery(""); }} className="flex h-9 w-full items-center justify-between px-3 text-left text-[13px] hover:bg-surface2/60">
                  {houseDisplayName(h.name)} <Plus size={13} className="text-ink3" />
                </button>
              </li>
            ))}
            {results.length === 0 && <li className="px-3 py-3 text-[12px] text-ink3">Nenhuma casa encontrada.</li>}
          </ul>
        </div>
      ) : (
        <button type="button" onClick={() => setAdding(true)} className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-accent-text hover:underline">
          <Plus size={14} /> {list.length ? "Recusar outra casa" : "Recusar uma casa"}
        </button>
      )}
    </>
  );
}

export function BankTab({ me }: { me: MeResponse }) {
  const { setMe } = useMe();
  const form = usePreferencesForm(me, setMe);
  const { saving, save } = useSaver(setMe);
  const access = useSaver(setMe);

  useEffect(() => {
    form.resetFrom(me);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me]);

  const stake = parsePtBrNumber(form.stakeInput);
  const bankroll = Number.isFinite(stake) && stake > 0 ? stake : 0;
  const threshold = parsePtBrNumber(form.thresholdInput);

  return (
    <>
      <Card id="bankroll-title" title="Banca e tips" description="O bot do Telegram e a lista de casas usam estes valores.">
        <div className="grid grid-cols-3 gap-3">
          <Field
            label="Banca"
            prefix="R$"
            inputMode="numeric"
            placeholder="3.000,00"
            error={form.stakeError}
            hint={bankroll > 0 ? `1 unidade = ${formatMoney(bankroll / 100)}` : "1 unidade = 1% da banca"}
            value={form.stakeInput === "" ? "" : stake.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, "");
              form.setStakeInput(digits ? toPtBr(Number(digits) / 100) : "");
            }}
          />
          <Field
            label="Avisar tips a partir de"
            suffix="% da banca"
            inputMode="decimal"
            error={form.thresholdError}
            hint={bankroll > 0 && Number.isFinite(threshold) ? `cerca de ${formatMoney((threshold / 100) * bankroll)} por aposta` : "da banca, por tip"}
            value={form.thresholdInput}
            onChange={(e) => form.setThresholdInput(e.target.value.replace(/[^\d,]/g, "").slice(0, 5))}
          />
          <Field
            label="Sugerir saque depois de"
            suffix="dias"
            inputMode="numeric"
            placeholder={String(DEFAULT_STALE_BET_DAYS)}
            error={form.staleDaysError}
            hint="sem apostar na casa"
            value={form.staleDaysInput}
            onChange={(e) => form.setStaleDaysInput(e.target.value.replace(/\D/g, "").slice(0, 3))}
          />
        </div>
      </Card>

      <Card id="house-access-title" title="Acesso às casas" description="A tip chega dizendo se você consegue entrar na casa ou o que falta.">
        {([
          ["hasVpn", "Tenho VPN", "Casas que só abrem com IP de fora do Brasil"],
          ["hasCrypto", "Tenho cripto", "Casas que só aceitam depósito em cripto (USDT, BTC…)"],
        ] as const).map(([field, title, hint]) => (
          <Row key={field} title={title} sub={hint}>
            <Switch on={!!me[field]} label={title} disabled={access.saving} onClick={() => void access.save({ [field]: !me[field] })} />
          </Row>
        ))}
      </Card>

      <Card id="refused-houses-title" title="Casas recusadas" description="Casas em que você não aposta. Escolha o que acontece quando a tip for de uma delas.">
        <RefusedHouses me={me} onSaved={setMe} />
      </Card>

      {form.dirty && (
        <SaveBar
          saving={saving}
          canSave={!saving && form.valid}
          onDiscard={() => form.resetFrom(me)}
          onSave={() => void save(form.buildPayload()).then((ok) => ok && actionToast.success({ title: "Alterações salvas" }))}
        />
      )}
    </>
  );
}
