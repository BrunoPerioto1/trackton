import { useMemo, useRef, useState, type DragEvent } from "react";
import { format, subDays } from "date-fns";
import { ArrowCounterClockwise, DotsSixVertical, Plus, X } from "@phosphor-icons/react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { DeskError } from "@/components/desktop/kit";
import { KpiStrip } from "@/components/dashboard/desktop/KpiStrip";
import { ICON_REGISTRY, resolveKpiIcon } from "@/components/dashboard/dashboard-icons";
import { useDashboardData } from "@/hooks/dashboard/use-dashboard-data";
import { useDashboardKpis } from "@/hooks/dashboard/use-dashboard-kpis";
import { useDashboardPreferences } from "@/hooks/dashboard/use-dashboard-preferences";
import { DASHBOARD_KPI_REGISTRY, ICON_IDS, MAX_VISIBLE_KPIS, MIN_VISIBLE_KPIS, NEGATIVE_COLORS, POSITIVE_COLORS, moveKpi, type DashboardPreferences, type KpiId, type KpiPreference } from "@/lib/dashboard-preferences";
import { cn } from "@/lib/utils";
import { SettingsBodySkeleton } from "./SettingsSkeleton";
import { Card } from "./parts";

type ColorMode = "default" | "neutral" | "custom";
const COLOR_MODES: { value: ColorMode; label: string; dots: [string, string] }[] = [
  { value: "default", label: "Verde / vermelho", dots: ["var(--dashboard-positive)", "var(--dashboard-negative)"] },
  { value: "neutral", label: "Neutro", dots: ["currentColor", "#85858D"] },
  { value: "custom", label: "Personalizado", dots: ["#2563EB", "#FBBF24"] },
];

/** A faixa real do Dashboard com os últimos 30 dias. */
function Preview({ preferences }: { preferences: DashboardPreferences }) {
  const filters = useMemo(() => {
    const today = new Date();
    return { startDate: format(subDays(today, 29), "yyyy-MM-dd"), endDate: format(today, "yyyy-MM-dd") };
  }, []);
  const { metrics, dailyData, loading, error } = useDashboardData(filters);
  const { input } = useDashboardKpis(filters, metrics);
  if (error) return <p className="py-6 text-center text-[13px] text-ink3">Não foi possível carregar a prévia.</p>;
  if (loading) return <Skeleton className="h-28 w-full rounded-xl" />;
  return (
    <div className="[&>div]:bg-background [&>div]:shadow-none">
      <KpiStrip input={input} preferences={preferences} daysWithBets={dailyData.filter((d) => d.totalBets > 0).length} comparison={null} />
    </div>
  );
}

/** Cada mudança salva sozinha, como no celular. */
export function DashboardTab() {
  const { me, preferences, save, saving, error, reloadMe } = useDashboardPreferences();
  const [dragRows, setDragRows] = useState<KpiPreference[] | null>(null);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const dragId = useRef<KpiId | null>(null);
  // Só a alça inicia o arraste.
  const handleArmed = useRef(false);

  if (!me) {
    return error ? <DeskError onRetry={reloadMe} /> : <SettingsBodySkeleton tab="dashboard" />;
  }

  const visible = preferences.kpis.filter((kpi) => kpi.visible);
  const hidden = preferences.kpis.filter((kpi) => !kpi.visible);
  const rows = dragRows ?? visible;
  const colors = preferences.performanceColors;
  const colorMode: ColorMode = !colors.enabled ? "neutral" : colors.customEnabled ? "custom" : "default";

  // Visíveis primeiro, na ordem da lista; ocultos no fim.
  function commit(nextVisible: KpiPreference[], nextHidden: KpiPreference[] = hidden) {
    void save({ ...preferences, kpis: [...nextVisible, ...nextHidden.map((kpi) => ({ ...kpi, visible: false }))] });
  }
  function move(from: number, to: number) {
    const next = moveKpi(visible, from, to);
    if (next === visible) return;
    setAnnouncement(`${DASHBOARD_KPI_REGISTRY[next[to].id].label}: posição ${to + 1} de ${visible.length}.`);
    commit(next);
  }
  function updateColors(patch: Partial<DashboardPreferences["performanceColors"]>) {
    void save({ ...preferences, performanceColors: { ...colors, ...patch } });
  }
  function onDragStart(event: DragEvent<HTMLLIElement>, id: KpiId) {
    if (!handleArmed.current || saving) return event.preventDefault();
    event.dataTransfer.effectAllowed = "move";
    dragId.current = id;
    setDragRows(visible);
  }
  function onDragOver(event: DragEvent<HTMLLIElement>, overId: KpiId) {
    if (!dragId.current || !dragRows) return;
    event.preventDefault();
    const from = dragRows.findIndex((row) => row.id === dragId.current);
    const to = dragRows.findIndex((row) => row.id === overId);
    if (from !== to) setDragRows(moveKpi(dragRows, from, to));
  }
  function onDragEnd() {
    if (dragRows && dragRows.some((row, i) => row.id !== visible[i].id)) commit(dragRows);
    dragId.current = null;
    handleArmed.current = false;
    setDragRows(null);
  }

  const full = visible.length >= MAX_VISIBLE_KPIS;

  return (
    <>
      <Card id="preview-title" title="Prévia" description="É assim que a faixa do Dashboard fica, com os últimos 30 dias.">
        <Preview preferences={preferences} />
      </Card>

      <Card id="indicators-title" title="Indicadores" description={`Arraste para mudar a ordem. O primeiro aparece maior. De ${MIN_VISIBLE_KPIS} a ${MAX_VISIBLE_KPIS}.`}>
        <ol aria-label="Ordem dos indicadores">
          {rows.map((kpi, index) => {
            const meta = DASHBOARD_KPI_REGISTRY[kpi.id];
            const IconComponent = resolveKpiIcon(kpi.id, kpi.icon);
            const busy = saving || !!dragRows;
            return (
              <li key={kpi.id} draggable onDragStart={(e) => onDragStart(e, kpi.id)} onDragOver={(e) => onDragOver(e, kpi.id)} onDrop={(e) => e.preventDefault()} onDragEnd={onDragEnd} className={cn("flex h-[46px] items-center gap-2 border-t border-line first:border-t-0", dragId.current === kpi.id && "opacity-50")}>
                <button
                  type="button"
                  aria-label={`Reordenar ${meta.label} (setas para cima e para baixo)`}
                  className="grid size-7 cursor-grab place-items-center rounded-md text-ink3 active:cursor-grabbing"
                  onPointerDown={() => { handleArmed.current = true; }}
                  onPointerUp={() => { handleArmed.current = false; }}
                  onKeyDown={(e) => {
                    if (saving || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
                    e.preventDefault();
                    move(index, index + (e.key === "ArrowUp" ? -1 : 1));
                  }}
                >
                  <DotsSixVertical size={15} />
                </button>
                <Popover>
                  <PopoverTrigger asChild>
                    <button type="button" disabled={busy} aria-label={`Alterar ícone de ${meta.label}`} title="Alterar ícone" className="grid size-7 place-items-center rounded-md text-ink3 hover:bg-surface2 hover:text-foreground">
                      <IconComponent size={15} />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-auto p-2">
                    <div className="grid grid-cols-5 gap-1">
                      {ICON_IDS.map((id) => {
                        const { icon: Option, label } = ICON_REGISTRY[id];
                        return (
                          <button type="button" key={id} title={label} aria-label={label} aria-pressed={kpi.icon === id} onClick={() => void save({ ...preferences, kpis: preferences.kpis.map((k) => (k.id === kpi.id ? { ...k, icon: id } : k)) })} className={cn("grid size-9 place-items-center rounded-md", kpi.icon === id ? "bg-soft text-accent-text" : "text-ink3 hover:bg-surface2")}>
                            <Option size={17} />
                          </button>
                        );
                      })}
                    </div>
                  </PopoverContent>
                </Popover>
                <span className="min-w-0 flex-1 truncate text-[14px]">
                  {meta.label}
                  {index === 0 && <span className="ml-3 text-[12px] text-ink3">principal</span>}
                </span>
                <button type="button" disabled={busy || visible.length <= MIN_VISIBLE_KPIS} aria-label={`Remover ${meta.label}`} title={visible.length <= MIN_VISIBLE_KPIS ? `Mínimo de ${MIN_VISIBLE_KPIS} indicadores` : undefined} onClick={() => commit(visible.filter((r) => r.id !== kpi.id), [...hidden, kpi])} className="grid size-8 place-items-center rounded-md text-ink3 hover:bg-surface2 hover:text-foreground disabled:opacity-30">
                  <X size={14} />
                </button>
              </li>
            );
          })}
        </ol>
        <p role="status" aria-live="polite" className="sr-only">{announcement}</p>

        {hidden.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-[13px] font-medium text-ink2">
              Adicionar ao Dashboard
              {full && <span className="ml-2 font-normal text-ink3">máximo de {MAX_VISIBLE_KPIS}: remova um para trocar</span>}
            </p>
            <div className="flex flex-wrap gap-2">
              {hidden.map((kpi) => (
                <button key={kpi.id} type="button" disabled={saving || full} onClick={() => commit([...visible, { ...kpi, visible: true }], hidden.filter((r) => r.id !== kpi.id))} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-2.5 text-[13px] text-ink2 hover:bg-surface2/60 hover:text-foreground disabled:opacity-45">
                  <Plus size={12} /> {DASHBOARD_KPI_REGISTRY[kpi.id].label}
                </button>
              ))}
            </div>
          </div>
        )}
      </Card>

      <Card id="colors-title" title="Cor dos resultados">
        <div role="radiogroup" aria-labelledby="colors-title" className="flex flex-wrap gap-2.5">
          {COLOR_MODES.map((m) => (
            <button key={m.value} type="button" role="radio" aria-checked={colorMode === m.value} disabled={saving} onClick={() => updateColors(m.value === "neutral" ? { enabled: false } : { enabled: true, customEnabled: m.value === "custom" })} className={cn("flex h-[38px] items-center gap-2 rounded-md border px-3 text-[13px]", colorMode === m.value ? "border-accent bg-soft" : "border-line hover:bg-surface2/60")}>
              {m.dots.map((color, i) => <span key={i} className="size-2.5 rounded-full" style={{ background: color }} />)}
              <span className="ml-0.5">{m.label}</span>
            </button>
          ))}
        </div>
        {colorMode === "custom" && (
          <div className="mt-4 space-y-3">
            {(["positive", "negative"] as const).map((side) => (
              <div key={side} className="flex items-center gap-4">
                <span className="w-16 text-[13px] text-ink3">{side === "positive" ? "Positivo" : "Negativo"}</span>
                <div className="flex gap-2" role="radiogroup" aria-label={side === "positive" ? "Cor positiva" : "Cor negativa"}>
                  {Object.entries(side === "positive" ? POSITIVE_COLORS : NEGATIVE_COLORS).map(([id, color]) => (
                    <button key={id} type="button" role="radio" aria-checked={colors[side] === id} aria-label={color.label} title={color.label} disabled={saving} onClick={() => updateColors({ [side]: id } as Partial<DashboardPreferences["performanceColors"]>)} className={cn("size-7 rounded-full ring-offset-2 ring-offset-surface", colors[side] === id ? "ring-2 ring-foreground/70" : "hover:ring-1 hover:ring-foreground/30")} style={{ backgroundColor: color.token }} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="flex items-center gap-3">
        <button type="button" disabled={saving} onClick={() => setRestoreOpen(true)} className="inline-flex items-center gap-1.5 text-[13px] text-ink2 hover:text-foreground disabled:opacity-50">
          <ArrowCounterClockwise size={14} /> Restaurar padrão
        </button>
        <p role="status" className={cn("text-[12px]", error ? "text-danger" : "text-ink3")}>
          {saving ? "Salvando…" : error ? "Alteração não salva. A configuração anterior foi mantida." : ""}
        </p>
      </div>

      <ConfirmDialog
        open={restoreOpen}
        onOpenChange={setRestoreOpen}
        title="Restaurar personalização?"
        description="Indicadores, ordem, ícones e cores voltarão para o padrão."
        confirmLabel="Restaurar"
        confirmDisabled={saving}
        onConfirm={() => {
          setRestoreOpen(false);
          void save(null);
        }}
      />
    </>
  );
}
