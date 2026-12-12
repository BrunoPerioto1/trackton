import { useEffect, useState } from "react";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { DateRange } from "react-day-picker";
import { CaretLeft, CaretRight, Info } from "@phosphor-icons/react";
import { BottomSheet } from "./BottomSheet";
import { Calendar } from "@/components/ui/calendar";
import { SheetButton } from "@/components/ui/sheet-parts";
import { cn } from "@/lib/utils";

interface PeriodCalendarSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  from: string;
  to: string;
  onApply: (from: string, to: string) => void;
  // true (default) = aberto de dentro de outro sheet (MobileFiltersSheet),
  // usa Drawer.NestedRoot. Passe false quando for o sheet raiz (ex.: aberto
  // direto de um botão no header, sem nenhum drawer por baixo).
  nested?: boolean;
}

// Grade do calendário esticada na largura do sheet (o Calendar base tem células
// fixas de 36px, pensadas pro popover do desktop — aqui sobrava um vão à
// direita). Só sobrescreve classNames: o Calendar compartilhado não muda.
// A pintura do intervalo (círculos sólidos no início/fim + faixa suave no
// miolo, arredondada nas pontas de cada semana) mora no index.css, em
// .period-range-cal — são camadas que classe utilitária não expressa bem.
// Aqui só vão os marcadores que aquele CSS procura.
const ACCENT_FAINT = "bg-accent/[0.08]";

const rangeCalendarClassNames = {
  months: "flex flex-col",
  month: "w-full space-y-2",
  caption: "relative flex h-11 items-center",
  caption_label: "pl-1 text-lg font-semibold capitalize",
  nav: "flex items-center",
  nav_button:
    "h-10 w-10 flex items-center justify-center rounded-full bg-foreground/[0.06] text-zinc-200 hover:text-foreground disabled:opacity-30 transition-colors",
  nav_button_previous: "absolute right-12",
  nav_button_next: "absolute right-0",
  table: "w-full border-collapse",
  head_row: "grid grid-cols-7",
  head_cell: "h-8 flex items-center justify-center text-[11px] font-medium uppercase tracking-wider text-zinc-500",
  // Respiro entre as semanas: cada uma vira uma pílula, não um bloco único.
  row: "grid grid-cols-7 mt-1.5",
  cell: "relative p-0 text-center text-sm",
  day: "h-11 w-full p-0 text-base font-medium text-foreground/85 rounded-full hover:bg-foreground/[0.06] transition-colors",
  day_selected: "day-selected",
  day_range_start: "day-range-start",
  day_range_end: "day-range-end",
  day_range_middle: "day-range-middle",
  day_outside: "day-outside text-zinc-500 opacity-40 aria-selected:opacity-60",
};

const fullDate = (date: Date) => format(date, "dd MMM yyyy", { locale: ptBR });
const shortDate = (date: Date) => format(date, "dd MMM", { locale: ptBR });

// Sheet do período personalizado — sem chips de atalho (Mês atual/60 dias/90
// dias), esse sheet já É o "personalizado".
export function PeriodCalendarSheet({ open, onOpenChange, from, to, onApply, nested = true }: PeriodCalendarSheetProps) {
  const [range, setRange] = useState<DateRange | undefined>(undefined);
  const [activeField, setActiveField] = useState<"from" | "to">("from");

  useEffect(() => {
    if (!open) return;
    setRange(from ? { from: parseISO(from), to: to ? parseISO(to) : undefined } : undefined);
    setActiveField("from");
  }, [open, from, to]);

  const days = range?.from && range?.to ? differenceInCalendarDays(range.to, range.from) + 1 : 0;

  const handleFieldClick = (field: "from" | "to") => {
    setActiveField(field);
    if (field === "from" && range?.from && range?.to) setRange({ from: undefined, to: undefined });
    else if (field === "to" && range?.from) setRange({ from: range.from, to: undefined });
  };

  const handleApply = () => {
    if (!range?.from || !range?.to) return;
    onApply(format(range.from, "yyyy-MM-dd"), format(range.to, "yyyy-MM-dd"));
    onOpenChange(false);
  };

  return (
    <BottomSheet
      nested={nested}
      open={open}
      onOpenChange={onOpenChange}
      onBack={nested ? () => onOpenChange(false) : undefined}
      hideClose={nested}
      title="Período"
      action={
        <span className="px-3 text-base text-zinc-400 tabular-nums" aria-live="polite">
          {days ? `${days} dia${days > 1 ? "s" : ""}` : ""}
        </span>
      }
      footer={
        <SheetButton disabled={!range?.from || !range?.to} onClick={handleApply}>
          {range?.from && range?.to
            ? `Usar ${format(range.from, "dd", { locale: ptBR })}${range.from.getMonth() === range.to.getMonth() ? "" : " " + format(range.from, "MMM", { locale: ptBR })} – ${shortDate(range.to)}`
            : range?.from
              ? "Escolha o fim"
              : "Escolha o início"}
        </SheetButton>
      }
    >
      {/* Início e Fim num controle só; o que está em edição fica azul. */}
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-foreground/[0.05] p-1">
        {(["from", "to"] as const).map((field) => {
          const date = field === "from" ? range?.from : range?.to;
          const isActive = activeField === field;
          return (
            <button
              key={field}
              type="button"
              aria-pressed={isActive}
              onClick={() => handleFieldClick(field)}
              className={cn(
                "min-h-[60px] rounded-xl border px-4 py-2 text-left transition-colors",
                isActive ? `border-accent ${ACCENT_FAINT}` : "border-transparent",
              )}
            >
              <span className={cn("block text-xs font-medium uppercase tracking-wider", isActive ? "text-accent-text" : "text-zinc-500")}>
                {field === "from" ? "Início" : "Fim"}
              </span>
              <span className={cn("mt-0.5 block text-base truncate", date ? "font-semibold text-foreground" : "text-zinc-500")}>
                {date ? fullDate(date) : "Escolher"}
              </span>
            </button>
          );
        })}
      </div>

      <div className="pt-4 pb-2">
        <Calendar
          mode="range"
          selected={range}
          onSelect={(next) => {
            setRange(next);
            if (next?.from && !next?.to) setActiveField("to");
          }}
          // Não existe aposta no futuro: dias depois de hoje ficam apagados
          // e a seta pro mês seguinte desliga.
          disabled={{ after: new Date() }}
          toMonth={new Date()}
          initialFocus
          className="period-range-cal p-0"
          classNames={{ ...rangeCalendarClassNames, day_disabled: "opacity-30 pointer-events-none" }}
          components={{
            IconLeft: () => <CaretLeft size={16} />,
            IconRight: () => <CaretRight size={16} />,
          }}
        />
        <p className="mt-3 flex items-center gap-1.5 text-[13px] text-zinc-500">
          <Info size={14} /> Dias depois de hoje ficam apagados
        </p>
      </div>
    </BottomSheet>
  );
}
