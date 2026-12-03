import { useMemo, useState } from "react";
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

/**
 * Casas que o usuário não aposta. O bot olha a casa principal da tip: no modo
 * "Avisar" a tip chega com "🚫 Você recusou a X"; no "Não enviar" ela nem
 * chega. Cada toque salva na hora, como o card de acesso.
 */
export function RefusedHousesCard({ me, onSaved }: { me: MeResponse; onSaved: (me: MeResponse) => void }) {
  const houses = useHouses();
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);

  const refused = useMemo(() => new Set(me.refusedHouseIds ?? []), [me.refusedHouseIds]);
  const mode: RefusedHouseMode = me.refusedHouseMode ?? "warn";

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return houses
      .filter((h) => !q || h.name.toLowerCase().includes(q))
      // Recusadas primeiro: é o que a pessoa volta pra conferir.
      .sort((a, b) => Number(refused.has(b.id)) - Number(refused.has(a.id)) || a.name.localeCompare(b.name));
  }, [houses, query, refused]);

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
          <p className="text-sm font-medium">Tip de casa recusada</p>
          <p className="text-xs text-muted">
            {refused.size === 0
              ? "Nenhuma casa recusada"
              : `${refused.size} ${refused.size === 1 ? "casa recusada" : "casas recusadas"}`}
          </p>
        </div>
        <Segmented
          label="Tip de casa recusada"
          value={mode}
          options={MODES}
          disabled={saving}
          onChange={(value) => void save({ refusedHouseMode: value })}
        />
      </div>

      <div className="px-5 py-3">
        <SearchField value={query} onChange={setQuery} placeholder="Buscar casa" />
      </div>

      <ul className="max-h-[320px] overflow-y-auto divide-y divide-border">
        {visible.map((h) => {
          const on = refused.has(h.id);
          return (
            <li key={h.id}>
              <button
                type="button"
                role="switch"
                aria-checked={on}
                disabled={saving}
                onClick={() => toggle(h.id)}
                className="w-full flex items-center gap-3 px-5 py-3 text-left disabled:opacity-60"
              >
                <HouseAvatar name={h.name} size="sm" />
                <span className="flex-1 min-w-0 truncate text-sm">{h.name}</span>
                <span
                  className={cn(
                    "shrink-0 text-xs font-medium rounded-full px-2.5 py-1 border",
                    on ? "bg-danger/10 border-danger/40 text-danger" : "border-border text-muted",
                  )}
                >
                  {on ? "Recusada" : "Recusar"}
                </span>
              </button>
            </li>
          );
        })}
        {visible.length === 0 && <li className="px-5 py-4 text-xs text-muted">Nenhuma casa encontrada.</li>}
      </ul>
    </div>
  );
}
