import { BottomSheet } from "./BottomSheet";
import { OptionRow, OptionBar } from "./OptionRow";
import { STATUS_OPTIONS } from "@/lib/bet-status";
import { SheetButton, SheetClear, SheetSection } from "@/components/ui/sheet-parts";

interface StatusSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selected: string[];
  onChange: (next: string[]) => void;
  /** Quantas apostas tem cada status (resultId → n), quando a tela sabe. */
  counts?: Record<string, number>;
}

// Os três que mais aparecem em cima; meia, cashout e cancelada num grupo à parte.
const MAIN = ["9", "1", "2"];

// Edita direto o rascunho da folha de filtros (mesmo array `selected`) —
// "Aplicar" aqui só fecha e volta pros filtros, sem um segundo commit.
export function StatusSheet({ open, onOpenChange, selected, onChange, counts }: StatusSheetProps) {
  const toggle = (value: string) => {
    onChange(selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]);
  };
  const row = (opt: (typeof STATUS_OPTIONS)[number]) => (
    <OptionRow
      key={opt.value}
      leading={<OptionBar color={opt.color} />}
      label={opt.label.replace(/ (\w)/, (_, c: string) => ` ${c.toLowerCase()}`)}
      count={counts?.[opt.value]}
      selected={selected.includes(opt.value)}
      onToggle={() => toggle(opt.value)}
    />
  );

  return (
    <BottomSheet
      nested
      open={open}
      onOpenChange={onOpenChange}
      onBack={() => onOpenChange(false)}
      hideClose
      title="Status"
      action={<SheetClear onClick={() => onChange([])} disabled={!selected.length} />}
      footer={
        <SheetButton onClick={() => onOpenChange(false)}>
          {selected.length > 0 ? `Aplicar · ${selected.length} status` : "Aplicar"}
        </SheetButton>
      }
    >
      <div className="pb-3">
        {STATUS_OPTIONS.filter((o) => MAIN.includes(o.value)).map(row)}
        <div className="my-3 border-t border-foreground/[0.08]" />
        <SheetSection label="Outros resultados">
          <div>{STATUS_OPTIONS.filter((o) => !MAIN.includes(o.value)).map(row)}</div>
        </SheetSection>
      </div>
    </BottomSheet>
  );
}
