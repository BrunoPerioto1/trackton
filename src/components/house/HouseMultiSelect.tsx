import { useMemo, useState } from "react";
import { CaretDown, MagnifyingGlass, type Icon } from "@phosphor-icons/react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { HouseOption } from "@/hooks/queries/use-houses";

interface HouseMultiSelectProps {
  houses: HouseOption[];
  selected: number[];
  onChange: (next: number[]) => void;
  className?: string;
  disabled?: boolean;
  label?: string;
  // Singular/plural do resumo e da busca. Reaproveitado pelo filtro de esporte.
  noun?: [string, string];
  allLabel?: string;
  /** Ícone antes do rótulo (barra de Casas). */
  icon?: Icon;
  /** `end` quando o gatilho fica na ponta direita da barra. */
  align?: "start" | "end";
  /** Sem campo de busca: para listas curtas (o filtro de Início das Tips). */
  searchable?: boolean;
}

// Multi-seleção de casas das barras de filtro do desktop (Apostas, Tips,
// Casas). Popover e não DropdownMenu por causa da busca: o typeahead do
// DropdownMenu rouba as teclas do campo. O mobile usa o CasaSheet.
export function HouseMultiSelect({
  houses,
  selected,
  onChange,
  className,
  disabled,
  label = "Casa",
  noun = ["casa", "casas"],
  allLabel = "Todas",
  icon: IconComponent,
  align = "start",
  searchable = true,
}: HouseMultiSelectProps) {
  const [search, setSearch] = useState("");

  const term = search.trim().toLowerCase();
  const filtered = useMemo(
    () => (term ? houses.filter((h) => h.name.toLowerCase().includes(term)) : houses),
    [houses, term]
  );

  const toggle = (id: number) =>
    onChange(selected.includes(id) ? selected.filter((v) => v !== id) : [...selected, id]);

  // Um nome só cabe na barra; a partir de duas casas o número é mais legível
  // que a lista truncada — as chips embaixo dizem quais são.
  const summary =
    selected.length === 0
      ? null
      : selected.length === 1
        ? (houses.find((h) => h.id === selected[0])?.name ?? `1 ${noun[0]}`)
        : `${selected.length} ${noun[1]}`;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          className={cn(
            "flex items-center gap-1.5 text-sm disabled:opacity-45 disabled:cursor-not-allowed",
            className
          )}
        >
          {IconComponent && <IconComponent size={15} className="text-zinc-400 shrink-0" />}
          {label && <span className="text-zinc-500 shrink-0">{label}</span>}
          <span className={cn("truncate", summary || !label ? "text-foreground" : "text-zinc-400")}>
            {summary ?? allLabel}
          </span>
          <CaretDown className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
        </button>
      </PopoverTrigger>

      <PopoverContent align={align} className="w-[260px] p-2">
        {searchable && <div className="relative mb-2">
          <MagnifyingGlass className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
          <Input
            placeholder={`Buscar ${noun[0]}`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 pl-8 text-sm"
          />
        </div>}

        <div className="max-h-[260px] overflow-y-auto">
          {filtered.map((h) => (
            <label
              key={h.id}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm text-zinc-200 hover:bg-foreground/[0.03]"
            >
              <Checkbox checked={selected.includes(h.id)} onCheckedChange={() => toggle(h.id)} />
              <span className="truncate">{h.name}</span>
            </label>
          ))}
          {filtered.length === 0 && (
            <p className="py-6 text-center text-sm text-zinc-500">Nenhum resultado.</p>
          )}
        </div>

        {selected.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="mt-2 w-full border-t border-foreground/10 pt-2 text-xs text-zinc-500 transition-colors hover:text-zinc-300"
          >
            Limpar seleção
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
}
