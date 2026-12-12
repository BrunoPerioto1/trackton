import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "./BottomSheet";
import { OptionRow } from "./OptionRow";
import { HouseAvatar } from "@/components/ui/house-avatar";
import { SearchField } from "@/components/ui/search-field";
import { SheetButton, SheetClear, SheetSection } from "@/components/ui/sheet-parts";
import { useHouseBalances } from "@/hooks/queries/use-houses";
import { formatInt, houseDisplayName } from "@/lib/format";

const RECENT_HOUSES_KEY = "apostas:recent-houses";

function readRecentHouseIds(): number[] {
  try {
    const raw = localStorage.getItem(RECENT_HOUSES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((v) => typeof v === "number") : [];
  } catch {
    return [];
  }
}

// Preferência por dispositivo: não existe "última vez usada" na API, então
// guardamos localmente as casas selecionadas ao aplicar (mais recente primeiro).
function pushRecentHouseIds(ids: number[]) {
  if (ids.length === 0) return;
  try {
    const current = readRecentHouseIds();
    const next = [...ids, ...current.filter((id) => !ids.includes(id))].slice(0, 5);
    localStorage.setItem(RECENT_HOUSES_KEY, JSON.stringify(next));
  } catch {
    // localStorage indisponível (aba anônima etc.) — sem recentes, sem drama
  }
}

interface CasaSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  houses: { id: number; name: string }[];
  houseIds: number[];
  onChange: (next: number[]) => void;
  // false quando o sheet abre direto da tela, sem outro sheet por baixo:
  // NestedRoot do vaul estoura se não houver drawer pai.
  nested?: boolean;
  // false = seleção única (usado no form de aposta): tocar já seleciona e
  // fecha o sheet, sem rodapé de Aplicar. Default true preserva o
  // comportamento de filtro (multi-seleção + Aplicar).
  multiple?: boolean;
  // Apostas por casa já conhecidas. O Mini App do Telegram não tem o login
  // do site: sem isto o sheet chamaria /house/balances, que pede JWT.
  counts?: Record<number, number>;
}

export function CasaSheet({
  open,
  onOpenChange,
  houses,
  houseIds,
  onChange,
  multiple = true,
  nested = true,
  counts,
}: CasaSheetProps) {
  const [search, setSearch] = useState("");
  const [recentIds, setRecentIds] = useState<number[]>([]);

  // Compartilhado com a tela de Casas: abrir o sheet nao refaz a requisicao se
  // ela ja estiver no cache.
  const { data: balanceRows } = useHouseBalances({ enabled: !counts });
  const balances = useMemo(() => {
    if (counts) return counts;
    const map: Record<number, number> = {};
    for (const r of balanceRows ?? []) map[r.houseId] = Number(r.totalBets);
    return map;
  }, [balanceRows, counts]);

  useEffect(() => {
    if (!open) return;
    setRecentIds(readRecentHouseIds());
    // Sem autofocus na busca de proposito: no mobile o teclado subia junto com
    // o sheet e comia metade da lista — pra escolher uma casa o toque na lista
    // resolve. Quem quer filtrar toca no campo e ai sim abre o teclado.
  }, [open]);

  const toggle = (id: number) => {
    if (!multiple) {
      onChange([id]);
      pushRecentHouseIds([id]);
      onOpenChange(false);
      return;
    }
    onChange(houseIds.includes(id) ? houseIds.filter((v) => v !== id) : [...houseIds, id]);
  };

  const term = search.trim().toLowerCase();
  const count = (id: number) => balances[id] ?? 0;
  const byName = (a: { name: string }, b: { name: string }) => houseDisplayName(a.name).localeCompare(houseDisplayName(b.name), "pt-BR");

  // Cada casa aparece uma vez só: as três mais usadas no topo (as marcadas
  // por último ganham do total), o resto em ordem alfabética.
  const recentHouses = recentIds.map((id) => houses.find((h) => h.id === id)).filter((h): h is { id: number; name: string } => !!h);
  const top = (recentHouses.length >= 3 ? recentHouses : [...recentHouses, ...[...houses].sort((a, b) => count(b.id) - count(a.id))])
    .filter((h, i, arr) => arr.findIndex((x) => x.id === h.id) === i && (recentHouses.includes(h) || count(h.id) > 0))
    .slice(0, 3);
  const rest = houses.filter((h) => !top.includes(h)).sort(byName);
  const found = term ? houses.filter((h) => h.name.toLowerCase().includes(term)).sort(byName) : [];

  const handleApply = () => {
    pushRecentHouseIds(houseIds);
    onOpenChange(false);
  };

  const row = (h: { id: number; name: string }) => {
    const n = count(h.id);
    return (
      <OptionRow
        key={h.id}
        single={!multiple}
        leading={<HouseAvatar name={h.name} size="lg" className="h-12 w-12 rounded-xl" />}
        label={houseDisplayName(h.name)}
        subtitle={balances[h.id] == null ? undefined : n ? `${formatInt(n)} ${n === 1 ? "aposta" : "apostas"}` : "Nenhuma aposta"}
        dimmed={balances[h.id] != null && !n}
        selected={houseIds.includes(h.id)}
        onToggle={() => toggle(h.id)}
      />
    );
  };

  return (
    <BottomSheet
      nested={nested}
      open={open}
      onOpenChange={onOpenChange}
      onBack={nested ? () => onOpenChange(false) : undefined}
      hideClose={nested}
      title="Casa"
      action={multiple ? <SheetClear onClick={() => onChange([])} disabled={!houseIds.length} /> : undefined}
      subHeader={<SearchField value={search} onChange={setSearch} placeholder={`Buscar entre ${houses.length} casas`} />}
      footer={
        multiple ? (
          <SheetButton onClick={handleApply}>
            {houseIds.length > 0 ? `Aplicar · ${houseIds.length} ${houseIds.length === 1 ? "casa" : "casas"}` : "Aplicar"}
          </SheetButton>
        ) : undefined
      }
    >
      <div className="space-y-4 pb-4 pt-2">
        {term ? (
          <div>
            {found.map(row)}
            {found.length === 0 && <p className="text-center py-6 text-sm text-zinc-500">Nenhuma casa encontrada.</p>}
          </div>
        ) : (
          <>
            {top.length > 0 && (
              <SheetSection label="Mais usadas">
                <div>{top.map(row)}</div>
              </SheetSection>
            )}
            <SheetSection label={top.length ? "Outras · A–Z" : "Todas · A–Z"}>
              <div>{rest.map(row)}</div>
            </SheetSection>
          </>
        )}
      </div>
    </BottomSheet>
  );
}
