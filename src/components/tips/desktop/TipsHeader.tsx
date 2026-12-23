import { Clock, MagnifyingGlass, SortAscending } from "@phosphor-icons/react";
import { HouseMultiSelect } from "@/components/house/HouseMultiSelect";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DK_CONTROL } from "@/components/desktop/styles";
import { TIP_GROUP_OPTIONS, type TipGroupId } from "@/lib/tip-schedule";
import { cn } from "@/lib/utils";

export type TipOrder = "recentes" | "inicio";

export function TipsHeader({
  search,
  onSearch,
  houses,
  houseIds,
  onHouses,
  pending,
  start,
  startCounts,
  onStart,
  order,
  onOrder,
}: {
  search: string;
  onSearch: (value: string) => void;
  houses: { id: number; name: string }[];
  houseIds: number[];
  onHouses: (ids: number[]) => void;
  /** Início e ordem só existem na fila pendente. */
  pending: boolean;
  start: string[];
  startCounts: Record<string, number>;
  onStart: (value: TipGroupId[]) => void;
  order: TipOrder;
  onOrder: (order: TipOrder) => void;
}) {
  // A multi-seleção trabalha com ids numéricos: o índice da opção faz o papel.
  const options = TIP_GROUP_OPTIONS.map((o, i) => ({ id: i, name: `${o.label} (${startCounts[o.value] ?? 0})` }));
  const ids = TIP_GROUP_OPTIONS.flatMap((o, i) => (start.includes(o.value) ? [i] : []));
  return (
    <>
      <label className={cn(DK_CONTROL, "w-[160px] xl:w-[220px] cursor-text focus-within:border-accent hover:bg-transparent")}>
        <MagnifyingGlass size={14} className="shrink-0 text-ink3" />
        <input
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Jogo ou mercado"
          aria-label="Buscar tips"
          className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink3"
        />
      </label>
      <HouseMultiSelect label="" allLabel="Casas" align="end" houses={houses} selected={houseIds} onChange={onHouses} className={cn(DK_CONTROL, "max-w-[180px]")} />
      {pending && (
        <>
          <HouseMultiSelect
            icon={Clock}
            label="Início"
            allLabel="Todos"
            noun={["início", "inícios"]}
            searchable={false}
            align="end"
            houses={options}
            selected={ids}
            onChange={(next) => onStart(next.map((i) => TIP_GROUP_OPTIONS[i].value))}
            className={cn(DK_CONTROL, "max-w-[220px]")}
          />
          <Select value={order} onValueChange={(v) => onOrder(v as TipOrder)}>
            <SelectTrigger aria-label="Ordem" className={cn(DK_CONTROL, "h-[34px] min-h-[34px] w-auto bg-transparent sm:min-h-[34px] sm:text-[13px]")}>
              <SortAscending size={14} className="mr-1.5 text-ink2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="inicio">Começa antes</SelectItem>
              <SelectItem value="recentes">Mais recentes</SelectItem>
            </SelectContent>
          </Select>
        </>
      )}
    </>
  );
}
