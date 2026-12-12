import { useEffect, useState } from "react";
import { Buildings } from "@phosphor-icons/react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { BottomSheet } from "@/components/apostas/BottomSheet";
import { CasaSheet } from "@/components/apostas/CasaSheet";
import { HouseStack, RowGroup, SelectRow, SheetButton, SheetChip, SheetChipRow, SheetClear, SheetSection } from "@/components/ui/sheet-parts";
import { formatInt, formatPercent, houseDisplayName } from "@/lib/format";
import { hasStarted, type TipGroupId } from "@/lib/tip-schedule";
import type { TipItem } from "@/api/routes/get-tips";

export type TipHorario = "all" | TipGroupId;
export type TipOrdem = "recentes" | "inicio" | "percent";

export interface TipFilters {
  houseIds: number[];
  horario: TipHorario;
  /** % mínima da banca, só desta tela (o mínimo do bot fica no Perfil). */
  minPercent: number;
  ordem: TipOrdem;
}

export const DEFAULT_TIP_FILTERS: TipFilters = { houseIds: [], horario: "all", minPercent: 0, ordem: "recentes" };

const HORARIOS: { value: TipHorario; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "upcoming", label: "A iniciar" },
  { value: "started", label: "Iniciados" },
  { value: "unknown", label: "Sem horário" },
];

const ORDENS: { value: TipOrdem; label: string }[] = [
  { value: "recentes", label: "Mais recentes" },
  { value: "inicio", label: "Começa antes" },
  { value: "percent", label: "Maior %" },
];

export function countTipFilters(f: TipFilters) {
  return [f.houseIds.length > 0, f.horario !== "all", f.minPercent > 0, f.ordem !== "recentes"].filter(Boolean).length;
}

/** Horário, % mínima e ordem rodam aqui; a casa vai pro servidor. */
export function applyTipFilters(tips: TipItem[], f: Omit<TipFilters, "houseIds">, now = new Date()): TipItem[] {
  const kept = tips.filter((tip) => {
    if (f.minPercent > 0 && (tip.percent ?? 0) < f.minPercent) return false;
    if (f.horario === "all") return true;
    if (f.horario === "unknown") return tip.eventStartAt == null;
    const started = hasStarted(tip.eventStartAt, now);
    return f.horario === "started" ? started : tip.eventStartAt != null && !started;
  });
  const time = (t: TipItem) => (t.eventStartAt ? new Date(t.eventStartAt).getTime() : Infinity);
  const sorted = [...kept];
  if (f.ordem === "recentes") sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  if (f.ordem === "inicio") sorted.sort((a, b) => time(a) - time(b));
  if (f.ordem === "percent") sorted.sort((a, b) => (b.percent ?? 0) - (a.percent ?? 0));
  return sorted;
}

const MAX_PERCENT = 2;

/**
 * Filtros da fila de tips numa folha só. Casa abre a mesma folha de casas das
 * Apostas; horário usa os blocos do sistema. O botão diz quantas sobram antes
 * de aplicar (contadas na lista que já está carregada).
 */
export function TipFilterSheet({
  open,
  onOpenChange,
  value,
  onApply,
  houses,
  tips,
  total,
  pending,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: TipFilters;
  onApply: (next: TipFilters) => void;
  houses: { id: number; name: string }[];
  /** Tips da aba (já filtradas por casa no servidor), pra contar o que sobra. */
  tips: TipItem[];
  /** Total da aba no servidor. Maior que `tips.length`: a lista veio cortada. */
  total: number;
  /** Horário só faz sentido na fila pendente. */
  pending: boolean;
}) {
  const [draft, setDraft] = useState(value);
  const [casaOpen, setCasaOpen] = useState(false);
  useEffect(() => {
    if (open) setDraft(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Com casa diferente da aplicada, a lista carregada não serve de conta.
  const sameHouses = draft.houseIds.join(",") === value.houseIds.join(",");
  // Horário, % e ordem só rodam no que veio (uma página): sem eles, quem conta
  // é o servidor.
  const clientActive = countTipFilters({ ...draft, houseIds: [] }) > 0;
  const truncated = total > tips.length;
  const left = !sameHouses ? null : clientActive ? applyTipFilters(tips, draft).length : total;
  const selected = draft.houseIds.map((id) => houses.find((h) => h.id === id)?.name).filter((n): n is string => !!n);
  const casaValue = selected.length === 0 ? "Todas" : selected.length <= 2 ? selected.map(houseDisplayName).join(", ") : `${selected.length} casas`;

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      hideClose
      title="Filtrar tips"
      action={<SheetClear onClick={() => setDraft(DEFAULT_TIP_FILTERS)} disabled={countTipFilters(draft) === 0} />}
      footer={
        <SheetButton
          onClick={() => {
            onApply(draft);
            onOpenChange(false);
          }}
        >
          {left === null ? "Ver tips" : `Ver ${left} ${left === 1 ? "tip" : "tips"}`}
        </SheetButton>
      }
    >
      <div className="space-y-6 pb-4">
        <SheetSection label="Casa">
          <RowGroup>
            <SelectRow
              icon={Buildings}
              label="Casas"
              preview={<HouseStack names={selected} />}
              value={casaValue}
              active={selected.length > 0}
              onClick={() => setCasaOpen(true)}
            />
          </RowGroup>
        </SheetSection>

        {pending && (
          <SheetSection label="Horário do jogo">
            <SheetChipRow>
              {HORARIOS.map((h) => (
                <SheetChip key={h.value} active={draft.horario === h.value} onClick={() => setDraft((d) => ({ ...d, horario: h.value }))}>
                  {h.label}
                </SheetChip>
              ))}
            </SheetChipRow>
          </SheetSection>
        )}

        <SheetSection label="% da banca mínima">
          <div className="flex items-center gap-5">
            <SliderPrimitive.Root
              value={[draft.minPercent]}
              min={0}
              max={MAX_PERCENT}
              step={0.1}
              onValueChange={([v]) => setDraft((d) => ({ ...d, minPercent: Math.round(v * 10) / 10 }))}
              className="relative flex h-8 flex-1 touch-none select-none items-center"
              aria-label="% da banca mínima"
            >
              <SliderPrimitive.Track className="relative h-1.5 grow overflow-hidden rounded-full bg-foreground/10">
                <SliderPrimitive.Range className="absolute h-full bg-accent" />
              </SliderPrimitive.Track>
              <SliderPrimitive.Thumb className="block h-7 w-7 rounded-full bg-white shadow-md outline-none" />
            </SliderPrimitive.Root>
            <span className="w-14 shrink-0 text-right text-lg font-semibold tabular-nums">
              {draft.minPercent > 0 ? formatPercent(draft.minPercent / 100, { decimals: 1 }) : "0%"}
            </span>
          </div>
        </SheetSection>

        <SheetSection label="Ordem">
          <SheetChipRow>
            {ORDENS.map((o) => (
              <SheetChip key={o.value} active={draft.ordem === o.value} onClick={() => setDraft((d) => ({ ...d, ordem: o.value }))}>
                {o.label}
              </SheetChip>
            ))}
          </SheetChipRow>
        </SheetSection>

        {truncated && clientActive && (
          <p className="text-sm text-zinc-500">
            Horário, % e ordem valem para as {formatInt(tips.length)} tips mais recentes de {formatInt(total)}.
          </p>
        )}
      </div>

      <CasaSheet
        open={casaOpen}
        onOpenChange={setCasaOpen}
        houses={houses}
        houseIds={draft.houseIds}
        onChange={(houseIds) => setDraft((d) => ({ ...d, houseIds }))}
      />
    </BottomSheet>
  );
}
