import { useState } from "react";
import { siteLabel } from "@/lib/house-url";
import { ArrowCounterClockwise, ArrowRight, ArrowSquareOut, MagnifyingGlass, PencilSimple, Plus, Prohibit, X } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { AdminPanel, COLUMN_HEAD } from "@/components/admin/AdminPanel";
import { FilterChip } from "@/components/ui/filter-chips";
import { useAdminHouses, useCreateAdminHouse } from "@/hooks/queries/use-admin";
import { splitAliases, useHouseCatalog, useHouseRowEditor } from "@/hooks/admin/use-admin-houses-view";
import { actionToast } from "@/lib/action-toast";
import { getErrorMessage } from "@/lib/api-error";
import { REGULATION_OPTIONS, SITE_HINT, type AdminHouse, type HouseRegulation } from "@/api/routes/get-admin";
import { Segmented } from "@/components/ui/segmented";
import { cn } from "@/lib/utils";
import { HouseLogoPicker } from "@/components/admin/HouseLogoPicker";
import { HouseFlagToggles, type HouseFlags } from "@/components/admin/HouseFlagToggles";

const GRID = "sm:grid sm:items-center sm:gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_90px_64px]";

// Sem busca, a tela abre nas casas de maior volume — são as que alguém mexe.
const PAGE = 10;

const FILTERS = [
  { id: "offshore", label: "Offshore", test: (h: AdminHouse) => h.regulation === "offshore" },
  { id: "federal", label: "Federal", test: (h: AdminHouse) => h.regulation === "federal" },
  { id: "vpn", label: "Pede VPN", test: (h: AdminHouse) => h.requiresVpn },
  { id: "crypto", label: "Cripto", test: (h: AdminHouse) => h.acceptsCrypto },
  { id: "noAlias", label: "Sem apelido", test: (h: AdminHouse) => h.aliases.length === 0 },
  { id: "alias", label: "Com apelido", test: (h: AdminHouse) => h.aliases.length > 0 },
  { id: "noSite", label: "Sem site", test: (h: AdminHouse) => h.isActive && !h.websiteUrl },
  { id: "inactive", label: "Inativas", test: (h: AdminHouse) => !h.isActive },
  { id: "all", label: "Todas", test: () => true },
] as const;

const iconButton =
  "w-7 h-7 flex items-center justify-center rounded-md opacity-45 hover:opacity-100 hover:bg-foreground/[0.07] transition disabled:opacity-20";

function HouseRow({ house }: { house: AdminHouse }) {
  const {
    pending,
    editing,
    startEdit,
    cancelEdit,
    saveEdit,
    name,
    setName,
    aliases,
    setAliases,
    site,
    setSite,
    regulation,
    setRegulation,
    flags,
    setFlags,
    adding,
    setAdding,
    newAlias,
    setNewAlias,
    addAlias,
    toggleActive,
  } = useHouseRowEditor(house);

  if (editing) {
    return (
      <div className={cn(GRID, "px-4 sm:px-6 py-3 border-b border-border last:border-b-0 flex flex-col gap-2")}>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome da casa" autoFocus />
        <Input
          value={aliases}
          onChange={(e) => setAliases(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && saveEdit()}
          placeholder="Apelidos separados por vírgula"
        />
        {/* Linha de baixo, embaixo de nome + apelidos: nas colunas estreitas de
            apostas/ações o domínio não caberia. */}
        <div className="flex flex-col sm:flex-row gap-2 sm:col-start-1 sm:col-span-2">
          <Segmented label="Regulação" value={regulation} options={REGULATION_OPTIONS} onChange={setRegulation} />
          <Input
            value={site}
            onChange={(e) => setSite(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && saveEdit()}
            placeholder={`Site (ex.: ${SITE_HINT[regulation].placeholder})`}
            title={SITE_HINT[regulation].help}
            inputMode="url"
            className="flex-1"
          />
        </div>
        <HouseFlagToggles value={flags} onChange={setFlags} className="sm:col-start-1 sm:col-span-2" />
        <div className="flex gap-2 sm:col-span-2 sm:justify-end">
          <Button size="sm" loading={pending} onClick={saveEdit}>
            {pending ? "Salvando…" : "Salvar"}
          </Button>
          <Button variant="secondary" size="sm" onClick={cancelEdit}>
            Cancelar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        GRID,
        "px-4 sm:px-6 py-2.5 border-b border-border last:border-b-0 flex flex-col gap-2 min-h-[46px]",
      )}
    >
      <div className="flex items-center gap-2 min-w-0">
        <HouseLogoPicker house={house} />
        <span className={cn("text-sm font-medium truncate", !house.isActive && "opacity-40")}>{house.name}</span>
        {house.websiteUrl && (
          <a
            href={house.websiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 opacity-45 hover:opacity-100 hover:text-accent-text transition"
            title={siteLabel(house.websiteUrl)}
            aria-label={`Abrir ${siteLabel(house.websiteUrl)}`}
          >
            <ArrowSquareOut size={13} />
          </a>
        )}
        {house.regulation === "offshore" && (
          <span className="text-[10px] font-medium tracking-wider px-1.5 py-0.5 rounded bg-accent/15 text-accent-text">
            OFFSHORE
          </span>
        )}
        {house.requiresVpn && (
          <span
            className="text-[10px] font-medium tracking-wider px-1.5 py-0.5 rounded bg-warning/15 text-warning"
            title="Site bloqueado no Brasil: só abre com VPN"
          >
            VPN
          </span>
        )}
        {house.acceptsCrypto && (
          <span
            className="text-[10px] font-medium tracking-wider px-1.5 py-0.5 rounded bg-foreground/[0.07] opacity-70"
            title="Aceita depósito e saque em cripto"
          >
            CRIPTO
          </span>
        )}
        {!house.isActive && (
          <span className="text-[10px] font-medium tracking-wider px-1.5 py-0.5 rounded bg-foreground/[0.07] opacity-50">
            INATIVA
          </span>
        )}
        {/* No celular a coluna de apostas não existe: o número vem pro lado do nome. */}
        <span className="sm:hidden ml-auto text-sm tabular-nums opacity-55">{house.betCount}</span>
      </div>

      <div className={cn("flex flex-wrap items-center gap-1.5 min-w-0", !house.isActive && "opacity-50")}>
        {house.aliases.length === 0 && !adding && <span className="text-sm opacity-40">sem apelido</span>}
        {house.aliases.map((alias) => (
          <span key={alias} className="text-xs px-2 py-1 rounded-md border border-border">
            {alias}
          </span>
        ))}
        {adding ? (
          <Input
            value={newAlias}
            onChange={(e) => setNewAlias(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") addAlias();
              if (e.key === "Escape") setAdding(false);
            }}
            onBlur={() => !newAlias.trim() && setAdding(false)}
            disabled={pending}
            placeholder="Novo apelido ↵"
            className="h-7 w-40 text-xs"
            autoFocus
          />
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex items-center gap-1 text-sm opacity-55 hover:opacity-100 hover:text-accent-text transition"
          >
            <Plus size={12} className="text-accent-text" />
            {house.aliases.length ? "apelido" : "cadastrar apelido"}
          </button>
        )}
      </div>

      <span className={cn("hidden sm:block text-sm tabular-nums text-right", !house.isActive && "opacity-40")}>
        {house.betCount}
      </span>

      <div className="flex justify-end gap-1 -mr-1.5">
        <button type="button" className={iconButton} onClick={startEdit} aria-label="Editar casa" title="Editar">
          <PencilSimple size={15} />
        </button>
        <button
          type="button"
          className={iconButton}
          disabled={pending}
          onClick={toggleActive}
          aria-label={house.isActive ? "Desativar casa" : "Reativar casa"}
          title={house.isActive ? "Desativar" : "Reativar"}
        >
          {house.isActive ? <Prohibit size={15} /> : <ArrowCounterClockwise size={15} />}
        </button>
      </div>
    </div>
  );
}

function NewHouseForm({ onDone }: { onDone: () => void }) {
  const create = useCreateAdminHouse();
  const [name, setName] = useState("");
  const [aliases, setAliases] = useState("");
  const [site, setSite] = useState("");
  // Nova casa nasce offshore: depois da MP as federais estão fora do ar.
  const [regulation, setRegulation] = useState<HouseRegulation>("offshore");
  const [flags, setFlags] = useState<HouseFlags>({ requiresVpn: false, acceptsCrypto: false });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    create.mutate(
      { name: name.trim(), aliases: splitAliases(aliases), websiteUrl: site.trim() || null, regulation, ...flags },
      {
        onSuccess: (house) => {
          actionToast.success({ title: `${house.name} cadastrada` });
          onDone();
        },
        // O 400 aqui é informativo — nome repetido com outra grafia, apelido
        // que já aponta pra outra casa. A mensagem do servidor diz qual.
        onError: (err) =>
          actionToast.error({ description: getErrorMessage(err, "Não foi possível cadastrar a casa.") }),
      },
    );
  };

  return (
    <form onSubmit={submit} className={cn(GRID, "px-4 sm:px-6 py-3 border-b border-border flex flex-col gap-2 bg-accent/[0.04]")}>
      <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome da casa" autoFocus />
      <Input
        value={aliases}
        onChange={(e) => setAliases(e.target.value)}
        placeholder="Apelidos separados por vírgula (opcional)"
      />
      <div className="flex flex-col sm:flex-row gap-2 sm:col-start-1 sm:col-span-2">
        <Segmented label="Regulação" value={regulation} options={REGULATION_OPTIONS} onChange={setRegulation} />
        <Input
          value={site}
          onChange={(e) => setSite(e.target.value)}
          placeholder={`Site (opcional, ex.: ${SITE_HINT[regulation].placeholder})`}
          title={SITE_HINT[regulation].help}
          inputMode="url"
          className="flex-1"
        />
      </div>
      <HouseFlagToggles value={flags} onChange={setFlags} className="sm:col-start-1 sm:col-span-2" />
      <div className="flex gap-2 sm:col-span-2 sm:justify-end">
        <Button type="submit" size="sm" disabled={!name.trim()} loading={create.isPending}>
          {create.isPending ? "Cadastrando…" : "Cadastrar"}
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={onDone} aria-label="Cancelar">
          <X size={14} />
        </Button>
      </div>
    </form>
  );
}

export function AdminHouses() {
  const { data: houses, isPending, isError, refetch } = useAdminHouses();
  const [adding, setAdding] = useState(false);
  const { search, setSearch, term, filter, setFilter, showAll, setShowAll, filtered, visible, hidden } =
    useHouseCatalog(houses, FILTERS, "all", PAGE);

  const actions = (
    <>
      <div className="relative flex-1 sm:w-60">
        <MagnifyingGlass size={15} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-35" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar casa ou apelido"
          className="pl-9"
        />
      </div>
      <Button onClick={() => setAdding(true)} disabled={adding} className="shrink-0">
        <Plus size={14} /> Nova casa
      </Button>
    </>
  );

  return (
    <AdminPanel
      eyebrow="Casas de aposta"
      title={houses ? `${houses.length} casas no catálogo` : "Casas no catálogo"}
      // O apelido é o que faz a tip achar a casa: `matchHouseIdByName` compara
      // por igualdade exata (depois de normalizar) antes de tentar semelhança.
      description={
        <>
          O apelido é a grafia que aparece na tip — “Superbet Brasil” aponta para{" "}
          <span className="font-medium text-foreground">SUPERBET</span>.
          <br />
          Site: casa federal só aceita .bet.br (ou liminar, como Zeroum); offshore aceita o domínio de fora — vira o botão de abrir a casa.
          <br />
          “Precisa de VPN” liga o verificador: quem abre o site com a conexão saindo pelo Brasil é avisado antes.
          <br />
          Cadastro global: vale para todos os usuários.
        </>
      }
      actions={actions}
      filters={
        houses &&
        FILTERS.map((f) => (
          <FilterChip
            key={f.id}
            active={filter === f.id}
            count={houses.filter(f.test).length}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </FilterChip>
        ))
      }
      footer={
        houses &&
        !isError && (
          <>
            <span className="opacity-45">
              {visible.length} de {filtered.length} · ordenado por volume
            </span>
            {hidden > 0 ? (
              <button type="button" onClick={() => setShowAll(true)} className="flex items-center gap-1 text-accent-text hover:underline">
                Ver todas as {filtered.length} casas <ArrowRight size={13} />
              </button>
            ) : (
              showAll &&
              filtered.length > PAGE && (
                <button type="button" onClick={() => setShowAll(false)} className="text-accent-text hover:underline">
                  Mostrar só as {PAGE} maiores
                </button>
              )
            )}
          </>
        )
      }
    >
      {isPending ? (
        <div className="p-4 space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-10 rounded-lg" delay={i * 60} />
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          bare
          title="Não foi possível carregar as casas"
          action={
            <Button variant="secondary" size="sm" onClick={() => void refetch()}>
              Tentar de novo
            </Button>
          }
        />
      ) : (
        <>
          <div className={cn(GRID, "hidden px-6 py-2.5 border-b border-border bg-foreground/[0.02]")}>
            <span className={COLUMN_HEAD}>Casa</span>
            <span className={COLUMN_HEAD}>Apelidos cadastrados</span>
            <span className={cn(COLUMN_HEAD, "text-right opacity-70")}>Apostas ▾</span>
            <span />
          </div>
          {adding && <NewHouseForm onDone={() => setAdding(false)} />}
          {visible.length === 0 ? (
            <EmptyState
              bare
              title="Nenhuma casa encontrada"
              description={term ? `Nada bate com "${search}" — nem no nome, nem nos apelidos.` : "Nenhuma casa neste filtro."}
            />
          ) : (
            visible.map((house) => <HouseRow key={house.id} house={house} />)
          )}
        </>
      )}
    </AdminPanel>
  );
}
