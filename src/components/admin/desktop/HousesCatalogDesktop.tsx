import { useState } from "react";
import { ArrowCounterClockwise, ArrowSquareOut, Buildings, MagnifyingGlass, PencilSimple, Plus, Prohibit } from "@phosphor-icons/react";
import { DeskError, DeskState } from "@/components/desktop/kit";
import { DK_CONTROL, DK_PRIMARY, DK_SECONDARY } from "@/components/desktop/styles";
import { HouseLogoPicker } from "@/components/admin/HouseLogoPicker";
import { useAdminHouses } from "@/hooks/queries/use-admin";
import { useHouseCatalog, useHouseRowEditor } from "@/hooks/admin/use-admin-houses-view";
import type { AdminHouse } from "@/api/routes/get-admin";
import { siteLabel } from "@/lib/house-url";
import { formatInt } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AdminCard, AdminLayout, Badge, Chips } from "./AdminLayout";
import { AdminRowsSkeleton } from "./AdminSkeleton";
import { HouseFormDialog } from "./HouseFormDialog";

const GRID = "grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_80px_72px] items-center gap-4 px-6";
// Sem busca, a tela abre nas casas de maior volume: são as que alguém mexe.
const PAGE = 10;

const FILTERS = [
  { id: "all", label: "Todas", test: () => true },
  { id: "offshore", label: "Offshore", test: (h: AdminHouse) => h.regulation === "offshore" },
  { id: "federal", label: "Federal", test: (h: AdminHouse) => h.regulation === "federal" },
  { id: "alias", label: "Com apelido", test: (h: AdminHouse) => h.aliases.length > 0 },
  { id: "noAlias", label: "Sem apelido", test: (h: AdminHouse) => h.aliases.length === 0 },
  { id: "noSite", label: "Sem site", test: (h: AdminHouse) => h.isActive && !h.websiteUrl },
  { id: "inactive", label: "Inativas", test: (h: AdminHouse) => !h.isActive },
] as const;

const ICON = "grid size-8 place-items-center rounded-md text-ink3 hover:bg-surface2 hover:text-foreground disabled:opacity-30";

function Row({ house, onEdit }: { house: AdminHouse; onEdit: () => void }) {
  const { pending, adding, setAdding, newAlias, setNewAlias, addAlias, toggleActive } = useHouseRowEditor(house);
  const methods = [house.requiresVpn && "VPN", house.acceptsPix && "Pix", house.acceptsCrypto && "Cripto"].filter((m): m is string => !!m);
  return (
    <li className={cn(GRID, "min-h-[52px] border-t border-line py-2 first:border-t-0")}>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <HouseLogoPicker house={house} />
        <span className={cn("truncate text-[14px] font-medium", !house.isActive && "text-ink3")}>{house.name}</span>
        {house.websiteUrl && (
          <a href={house.websiteUrl} target="_blank" rel="noopener noreferrer" title={siteLabel(house.websiteUrl)} aria-label={`Abrir ${siteLabel(house.websiteUrl)}`} className="text-ink3 hover:text-accent-text">
            <ArrowSquareOut size={13} />
          </a>
        )}
        {!house.isActive && <Badge>Inativa</Badge>}
        {methods.map((m) => <Badge key={m}>{m}</Badge>)}
        {house.regulation === "offshore" && <Badge tone="accent">Offshore</Badge>}
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
        {house.aliases.map((alias) => <Badge key={alias}>{alias}</Badge>)}
        {adding ? (
          <input
            autoFocus
            value={newAlias}
            disabled={pending}
            placeholder="Novo apelido ↵"
            aria-label={`Novo apelido da ${house.name}`}
            onChange={(e) => setNewAlias(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") addAlias();
              if (e.key === "Escape") setAdding(false);
            }}
            onBlur={() => !newAlias.trim() && setAdding(false)}
            className="h-7 w-40 rounded-md border border-line bg-background px-2 text-[12px] outline-none focus:border-accent"
          />
        ) : (
          <button type="button" onClick={() => setAdding(true)} className="text-[13px] text-ink3 hover:text-accent-text">+ apelido</button>
        )}
      </div>
      <span className={cn("text-right text-[14px] tabular-nums", !house.isActive && "text-ink3")}>{formatInt(house.betCount)}</span>
      <div className="flex justify-end">
        <button type="button" onClick={onEdit} aria-label={`Editar ${house.name}`} title="Editar" className={ICON}>
          <PencilSimple size={15} />
        </button>
        <button type="button" disabled={pending} onClick={toggleActive} aria-label={`${house.isActive ? "Desativar" : "Reativar"} ${house.name}`} title={house.isActive ? "Desativar" : "Reativar"} className={ICON}>
          {house.isActive ? <Prohibit size={15} /> : <ArrowCounterClockwise size={15} />}
        </button>
      </div>
    </li>
  );
}

export function HousesCatalogDesktop() {
  const { data: houses, isPending, isError, refetch } = useAdminHouses();
  const [editing, setEditing] = useState<AdminHouse | "new" | null>(null);
  const { search, setSearch, term, filter, setFilter, showAll, setShowAll, filtered, visible, hidden } =
    useHouseCatalog(houses, FILTERS, "all", PAGE);

  return (
    <AdminLayout
      actions={
        <>
          <label className={cn(DK_CONTROL, "w-[220px] cursor-text focus-within:border-accent hover:bg-transparent")}>
            <MagnifyingGlass size={14} className="shrink-0 text-ink3" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Casa ou apelido" aria-label="Buscar casa ou apelido" className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink3" />
          </label>
          <button type="button" onClick={() => setEditing("new")} className={DK_PRIMARY}>
            <Plus size={14} weight="bold" /> Nova casa
          </button>
        </>
      }
    >
      <AdminCard label="Catálogo de casas">
        <Chips label="Filtro" value={filter} onChange={setFilter} options={FILTERS.map((f) => ({ value: f.id, label: f.label, count: houses?.filter(f.test).length }))} />
        <div className={cn(GRID, "h-9 border-b border-line text-[12px] text-ink3")}>
          <span>Casa</span>
          <span>Apelidos que aparecem na tip</span>
          <span className="text-right">Apostas</span>
          <span />
        </div>
        {isPending ? (
          <AdminRowsSkeleton />
        ) : isError ? (
          <DeskError bare onRetry={() => void refetch()} />
        ) : visible.length === 0 ? (
          <DeskState bare icon={<Buildings size={22} />} title="Nenhuma casa encontrada" description={term ? `Nada bate com "${search}", nem no nome, nem nos apelidos.` : "Nenhuma casa neste filtro."} action={term ? <button type="button" onClick={() => setSearch("")} className={DK_SECONDARY}>Limpar busca</button> : undefined} />
        ) : (
          <>
            <ul>{visible.map((house) => <Row key={house.id} house={house} onEdit={() => setEditing(house)} />)}</ul>
            <div className="flex items-center justify-between border-t border-line px-6 py-3 text-[12px] text-ink3">
              <span>{visible.length} de {filtered.length} · ordenado por volume</span>
              {hidden > 0 ? (
                <button type="button" onClick={() => setShowAll(true)} className="text-accent-text hover:underline">Ver todas as {filtered.length} casas</button>
              ) : (
                showAll && filtered.length > PAGE && (
                  <button type="button" onClick={() => setShowAll(false)} className="text-accent-text hover:underline">Mostrar só as {PAGE} maiores</button>
                )
              )}
            </div>
          </>
        )}
      </AdminCard>
      {editing && <HouseFormDialog house={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </AdminLayout>
  );
}
