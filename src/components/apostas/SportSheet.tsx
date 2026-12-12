import { useQuery } from "@tanstack/react-query";
import { BottomSheet } from "./BottomSheet";
import { OptionRow } from "./OptionRow";
import { SportIcon } from "./SportIcon";
import { getDashboardBySport } from "@/api/routes/get-dashboard-by-sport";
import type { SportDto } from "@/api/routes/get-bets";
import { SheetButton, SheetChip, SheetClear, SheetSection } from "@/components/ui/sheet-parts";
import { formatInt } from "@/lib/format";

interface SportSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sports: SportDto[];
  selected: number[];
  onChange: (next: number[]) => void;
  // false = seleção única (form de aposta): tocar seleciona e fecha, sem
  // rodapé — mesmo contrato do CasaSheet.
  multiple?: boolean;
  nested?: boolean;
  /** Contagem por esporte (id → n). Sem ela, a folha busca o total de cada um. */
  counts?: Record<number, number>;
}

/** Quantas apostas a conta tem em cada esporte, desde sempre. */
function useSportCounts(sports: SportDto[], enabled: boolean): Record<number, number> {
  const { data } = useQuery({
    queryKey: ["dashboard", "by-sport", "all-time"],
    queryFn: () => getDashboardBySport({}),
    enabled,
  });
  const out: Record<number, number> = {};
  for (const row of data ?? []) {
    const sport = sports.find((s) => s.name.toLowerCase() === row.sport.toLowerCase());
    if (sport) out[sport.id] = row.bets;
  }
  return out;
}

const iconBox = "h-12 w-12 shrink-0 rounded-xl flex items-center justify-center bg-foreground/[0.06] text-zinc-300 [&_svg]:size-[22px]";

// Esportes com aposta primeiro, com quantidade e a fatia de cada um; os sem
// aposta viram chips compactos embaixo — a lista de 20 cabe sem rolar.
export function SportSheet({ open, onOpenChange, sports, selected, onChange, multiple = true, nested = true, counts: given }: SportSheetProps) {
  const fetched = useSportCounts(sports, open && !given);
  const counts = given ?? fetched;
  const toggle = (id: number) => {
    if (!multiple) {
      onChange([id]);
      onOpenChange(false);
      return;
    }
    onChange(selected.includes(id) ? selected.filter((v) => v !== id) : [...selected, id]);
  };

  const used = sports.filter((s) => (counts[s.id] ?? 0) > 0).sort((a, b) => counts[b.id] - counts[a.id]);
  const others = sports.filter((s) => !(counts[s.id] > 0));
  const max = Math.max(1, ...used.map((s) => counts[s.id]));
  const selectedNames = sports.filter((s) => selected.includes(s.id)).map((s) => s.name);

  const row = (s: SportDto, withBar: boolean) => (
    <OptionRow
      key={s.id}
      single={!multiple}
      leading={<span className={iconBox}><SportIcon name={s.name} /></span>}
      label={s.name}
      subtitle={counts[s.id] ? `${formatInt(counts[s.id])} ${counts[s.id] === 1 ? "aposta" : "apostas"}` : undefined}
      trailing={
        withBar && (
          <span className="h-1 w-20 shrink-0 overflow-hidden rounded-full bg-foreground/10" aria-hidden="true">
            <span className="block h-full rounded-full bg-accent-text" style={{ width: `${Math.max(6, (counts[s.id] / max) * 100)}%` }} />
          </span>
        )
      }
      selected={selected.includes(s.id)}
      onToggle={() => toggle(s.id)}
    />
  );

  return (
    <BottomSheet
      nested={nested}
      open={open}
      onOpenChange={onOpenChange}
      onBack={nested && multiple ? () => onOpenChange(false) : undefined}
      hideClose={nested && multiple}
      title="Esporte"
      action={multiple ? <SheetClear onClick={() => onChange([])} disabled={!selected.length} /> : undefined}
      footer={
        multiple ? (
          <SheetButton onClick={() => onOpenChange(false)}>
            {selectedNames.length === 0
              ? "Aplicar"
              : selectedNames.length === 1
                ? `Aplicar · ${selectedNames[0]}`
                : `Aplicar · ${selectedNames.length} esportes`}
          </SheetButton>
        ) : undefined
      }
    >
      <div className="space-y-5 pb-4">
        {used.length > 0 ? (
          <SheetSection label="Que você aposta">
            <div>{used.map((s) => row(s, multiple))}</div>
          </SheetSection>
        ) : (
          <div>{sports.map((s) => row(s, false))}</div>
        )}
        {used.length > 0 && others.length > 0 && (
          <SheetSection label="Outros · sem apostas ainda">
            <div className="flex flex-wrap gap-2">
              {others.map((s) => (
                <SheetChip key={s.id} active={selected.includes(s.id)} onClick={() => toggle(s.id)} className="h-10 text-[15px]">
                  {s.name}
                </SheetChip>
              ))}
            </div>
          </SheetSection>
        )}
      </div>
    </BottomSheet>
  );
}
