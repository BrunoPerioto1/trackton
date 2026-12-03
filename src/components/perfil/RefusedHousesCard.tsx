import { useMemo, useState } from "react";
import { Check, Plus, X } from "@phosphor-icons/react";
import type { MeResponse, RefusedHouseMode } from "@/api/routes/get-me";
import { patchMe } from "@/api/routes/patch-me";
import { useHouses } from "@/hooks/queries/use-houses";
import { actionToast } from "@/lib/action-toast";
import { getErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/utils";
import { HouseAvatar } from "@/components/ui/house-avatar";
import { SearchField } from "@/components/ui/search-field";
import { Segmented } from "@/components/ui/segmented";
import { SETTINGS_CARD } from "./SettingsSection";

const MODES = [
  { value: "warn", label: "Avisar na tip" },
  { value: "skip", label: "Não enviar" },
] as const;

const MODE_HINT: Record<RefusedHouseMode, string> = {
  warn: "A tip chega com “🚫 Você recusou a …”",
  skip: "A tip dessas casas não chega pra você",
};

// Resultados da busca: o bastante pra achar a casa sem virar uma lista longa.
const MAX_RESULTS = 6;

/**
 * Casas que o usuário não aposta. As recusadas ficam à vista como chips; a
 * busca só serve pra adicionar. O bot olha a casa principal da tip. Cada
 * toque salva na hora, como o card de acesso.
 */
export function RefusedHousesCard({ me, onSaved }: { me: MeResponse; onSaved: (me: MeResponse) => void }) {
  const houses = useHouses();
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);

  const refusedIds = useMemo(() => me.refusedHouseIds ?? [], [me.refusedHouseIds]);
  const refused = useMemo(() => new Set(refusedIds), [refusedIds]);
  const mode: RefusedHouseMode = me.refusedHouseMode ?? "warn";

  const refusedHouses = useMemo(
    () => houses.filter((h) => refused.has(h.id)).sort((a, b) => a.name.localeCompare(b.name)),
    [houses, refused],
  );

  const q = query.trim().toLowerCase();
  const results = useMemo(
    () =>
      q
        ? houses
            .filter((h) => h.name.toLowerCase().includes(q))
            .sort((a, b) => Number(b.name.toLowerCase().startsWith(q)) - Number(a.name.toLowerCase().startsWith(q)) || a.name.localeCompare(b.name))
            .slice(0, MAX_RESULTS)
        : [],
    [houses, q],
  );

  const save = async (params: Parameters<typeof patchMe>[0]) => {
    setSaving(true);
    try {
      onSaved(await patchMe(params));
    } catch (err) {
      actionToast.error({ description: getErrorMessage(err, "Não foi possível salvar.") });
    } finally {
      setSaving(false);
    }
  };

  const toggle = (id: number) => {
    const next = new Set(refused);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    void save({ refusedHouseIds: [...next] });
  };

  return (
    <div className={cn(SETTINGS_CARD, "divide-y divide-border")}>
      <div className="flex flex-wrap items-center gap-3 px-5 py-4">
        <div className="flex-1 min-w-[180px]">
          <p className="text-sm font-medium">Quando a tip for de uma delas</p>
          <p className="text-xs text-muted">{MODE_HINT[mode]}</p>
        </div>
        <Segmented
          label="Quando a tip for de uma casa recusada"
          value={mode}
          options={MODES}
          disabled={saving}
          onChange={(value) => void save({ refusedHouseMode: value })}
        />
      </div>

      <div className="px-5 py-4 space-y-3">
        {refusedHouses.length === 0 ? (
          <p className="text-xs text-muted">Nenhuma casa recusada. Busque abaixo pra adicionar.</p>
        ) : (
          <ul className="flex flex-wrap gap-2" aria-label="Casas recusadas">
            {refusedHouses.map((h) => (
              <li key={h.id}>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => toggle(h.id)}
                  aria-label={`Tirar ${h.name} das recusadas`}
                  className="group flex items-center gap-2 h-9 pl-1.5 pr-2.5 rounded-full border border-border bg-background text-sm transition-colors hover:border-danger/50 disabled:opacity-60"
                >
                  <HouseAvatar name={h.name} size="sm" className="rounded-full" />
                  <span>{h.name}</span>
                  <X size={14} className="text-muted group-hover:text-danger" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <SearchField value={query} onChange={setQuery} placeholder="Buscar casa pra recusar" />

        {q && (
          <ul className="rounded-xl border border-border divide-y divide-border overflow-hidden">
            {results.map((h) => {
              const on = refused.has(h.id);
              return (
                <li key={h.id}>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    disabled={saving}
                    onClick={() => toggle(h.id)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-foreground/[0.03] disabled:opacity-60"
                  >
                    <HouseAvatar name={h.name} size="sm" />
                    <span className="flex-1 min-w-0 truncate text-sm">{h.name}</span>
                    {on ? (
                      <span className="flex items-center gap-1 text-xs font-medium text-danger">
                        <Check size={14} weight="bold" /> Recusada
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs text-muted">
                        <Plus size={14} /> Recusar
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
            {results.length === 0 && <li className="px-3 py-3 text-xs text-muted">Nenhuma casa com “{query.trim()}”.</li>}
          </ul>
        )}
      </div>
    </div>
  );
}
