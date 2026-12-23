import { Link } from "react-router-dom";
import { Check, SlidersHorizontal } from "@phosphor-icons/react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useDashboardPreferences } from "@/hooks/dashboard/use-dashboard-preferences";
import { DASHBOARD_KPI_REGISTRY, MAX_VISIBLE_KPIS, MIN_VISIBLE_KPIS, type KpiId } from "@/lib/dashboard-preferences";
import { cn } from "@/lib/utils";

/** Escolhe os indicadores sem sair do Dashboard. É a mesma preferência de Configurações. */
export function KpiPicker() {
  const { me, preferences, save, saving } = useDashboardPreferences();
  const visible = preferences.kpis.filter((kpi) => kpi.visible);
  const hidden = preferences.kpis.filter((kpi) => !kpi.visible);
  const full = visible.length >= MAX_VISIBLE_KPIS;

  // Visíveis primeiro, na ordem da faixa: o que entra vai para o fim dela.
  function toggle(id: KpiId) {
    const kpis = visible.some((kpi) => kpi.id === id)
      ? [...visible.filter((kpi) => kpi.id !== id), ...preferences.kpis.filter((kpi) => kpi.id === id).map((kpi) => ({ ...kpi, visible: false })), ...hidden]
      : [...visible, ...hidden.filter((kpi) => kpi.id === id).map((kpi) => ({ ...kpi, visible: true })), ...hidden.filter((kpi) => kpi.id !== id)];
    void save({ ...preferences, kpis });
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" disabled={!me} aria-label="Escolher indicadores" title="Escolher indicadores" className="grid size-7 place-items-center rounded-md text-ink3 hover:bg-surface2 hover:text-foreground data-[state=open]:bg-surface2">
          <SlidersHorizontal size={14} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-0">
        <div className="flex items-center justify-between gap-3 px-3 pb-1 pt-3">
          <p className="text-[13px] font-semibold">Indicadores</p>
          <p className="text-xs tabular-nums text-ink3" role="status">{visible.length} de {MAX_VISIBLE_KPIS}</p>
        </div>
        <p className="px-3 pb-2 text-xs text-ink3">{full ? "Desmarque um para trocar." : "Marque o que quer ver na faixa."}</p>
        <div role="group" aria-label="Indicadores do Dashboard" className="max-h-[300px] overflow-y-auto border-y border-line p-1">
          {[...visible, ...hidden].map((kpi) => {
            const blocked = kpi.visible ? visible.length <= MIN_VISIBLE_KPIS : full;
            return (
              <button
                key={kpi.id}
                type="button"
                role="checkbox"
                aria-checked={kpi.visible}
                disabled={saving || blocked}
                onClick={() => toggle(kpi.id)}
                className={cn("flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-[13px] hover:bg-surface2", blocked && "opacity-45")}
              >
                <span className={cn("grid size-4 shrink-0 place-items-center rounded border", kpi.visible ? "border-accent bg-accent text-white" : "border-ink3")}>
                  {kpi.visible && <Check size={10} weight="bold" />}
                </span>
                <span className="truncate">{DASHBOARD_KPI_REGISTRY[kpi.id].label}</span>
              </button>
            );
          })}
        </div>
        <Link to="/profile/dashboard" className="block px-3 py-2.5 text-[13px] font-medium text-accent-text hover:underline">Ordem e cores em Configurações</Link>
      </PopoverContent>
    </Popover>
  );
}
