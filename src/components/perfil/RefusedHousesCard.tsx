import { useMemo, useState } from "react";
import { X } from "@phosphor-icons/react";
import type { MeResponse, RefusedHouseMode } from "@/api/routes/get-me";
import { patchMe } from "@/api/routes/patch-me";
import { useHouses } from "@/hooks/queries/use-houses";
import { actionToast } from "@/lib/action-toast";
import { getErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/utils";
import { HouseAvatar } from "@/components/ui/house-avatar";
import { SearchField } from "@/components/ui/search-field";
import { Segmented } from "@/components/ui/segmented";

const SETTINGS_CARD = "rounded-xl border border-border bg-card";

const MODES = [
  { value: "warn", label: "Avisar" },
  { value: "skip", label: "Não enviar" },
] as const;

// Resultados da busca: o bastante pra achar a casa sem virar uma lista longa.
const MAX_RESULTS = 6;

/**
 * Casas que o usuário não aposta. As recusadas ficam à vista como chips; a
 * busca só serve pra adicionar. Cada casa tem a sua ação: avisar na tip ou
 * nem enviar. O bot olha a casa principal da tip. Cada toque salva na hora.
 */
export function RefusedHousesCard({ me, onSaved }: { me: MeResponse; onSaved: (me: MeResponse) => void }) {
  const houses = useHouses();
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);

  const refusedIds = useMemo(() => me.refusedHouseIds ?? [], [me.refusedHouseIds]);
  const refused = useMemo(() => new Set(refusedIds), [refusedIds]);
  const skipped = useMemo(() => new Set(me.refusedHouseSkipIds ?? []), [me.refusedHouseSkipIds]);
  const modeOf = (id: number): RefusedHouseMode => (skipped.has(id) ? "skip" : "warn");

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
    <div className={cn(SETTINGS_CARD, "divide-y divide-border")}>
      <div className="px-5 py-4">
        <p className="text-sm font-medium">Quando a tip for de uma delas</p>
        <p className="text-xs text-muted">
          <b className="font-medium text-foreground">Avisar</b>: chega com “🚫 Você recusou a …” ·{" "}
          <b className="font-medium text-foreground">Não enviar</b>: nem chega. Escolha por casa.
        </p>
      </div>

      <div className="px-5 py-4 space-y-3">
        {refusedHouses.length === 0 ? (
          <p className="text-xs text-muted">Nenhuma casa recusada. Busque abaixo pra adicionar.</p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border" aria-label="Casas recusadas">
            {refusedHouses.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center gap-3 px-3 py-2">
                <HouseAvatar name={h.name} size="sm" className="rounded-full" />
                <span className="flex-1 min-w-0 truncate text-sm">{h.name}</span>
                <Segmented
                  label={`Tip da ${h.name}`}
                  value={modeOf(h.id)}
                  options={MODES}
                  disabled={saving}
                  onChange={(value) => setHouse(h.id, value)}
                />
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setHouse(h.id, null)}
                  aria-label={`Tirar ${h.name} das recusadas`}
                  className="grid place-items-center size-8 rounded-full text-muted transition-colors hover:text-danger hover:bg-danger/10 disabled:opacity-60"
                >
                  <X size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}

        <SearchField value={query} onChange={setQuery} placeholder="Buscar casa pra recusar" />

        {q && (
          <ul className="rounded-xl border border-border divide-y divide-border overflow-hidden">
            {results.map((h) => {
              const current = refused.has(h.id) ? modeOf(h.id) : null;
              return (
                <li key={h.id} className="flex items-center gap-3 px-3 py-2">
                  <HouseAvatar name={h.name} size="sm" />
                  <span className="flex-1 min-w-0 truncate text-sm">{h.name}</span>
                  {MODES.map((m) => (
                    <button
                      key={m.value}
                      type="button"
                      aria-pressed={current === m.value}
                      disabled={saving}
                      onClick={() => setHouse(h.id, current === m.value ? null : m.value)}
                      className={cn(
                        "h-7 px-2.5 rounded-full border text-xs transition-colors disabled:opacity-60",
                        current === m.value
                          ? "border-danger/50 bg-danger/10 text-danger font-medium"
                          : "border-border text-muted hover:text-foreground",
                      )}
                    >
                      {m.label}
                    </button>
                  ))}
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
