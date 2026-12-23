import { useState } from "react";
import { CaretDown, Check, Database, MagnifyingGlass, Minus, Plus, Target, Trash, Warning } from "@phosphor-icons/react";
import { DeskError, DeskState } from "@/components/desktop/kit";
import { DeskModal, DeskModalBody, DeskModalFooter } from "@/components/desktop/modal";
import { DK_CONTROL, DK_PRIMARY, DK_SECONDARY } from "@/components/desktop/styles";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SportIcon } from "@/components/apostas/SportIcon";
import { CoveragePanel, LegendPopover, Note } from "@/components/admin/AdminScanner";
import { FIELD } from "@/components/perfil/desktop/parts";
import {
  FACTS_SPORT,
  FLAGS,
  STATUS_FILTERS,
  collectTitle,
  coverageWarning,
  gamesText,
  useNewTournament,
  useSetFlag,
  type StatusId,
} from "@/hooks/admin/scanner-shared";
import { useAdminScanner, useDeleteAdminScanner } from "@/hooks/queries/use-admin";
import { actionToast } from "@/lib/action-toast";
import { getErrorMessage } from "@/lib/api-error";
import { ageParts, formatSaoPaulo } from "@/lib/admin-health";
import { collectLabel, collectSummary } from "@/lib/scanner";
import type { ScannerTournament } from "@/api/routes/get-admin";
import { formatInt } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AdminCard, AdminLayout, Badge, Chips } from "./AdminLayout";
import { AdminRowsSkeleton } from "./AdminSkeleton";

const GRID = "grid grid-cols-[minmax(0,1fr)_132px_repeat(4,64px)_64px] items-center gap-x-1 px-4 xl:grid-cols-[minmax(0,1fr)_200px_repeat(4,92px)_68px] xl:gap-x-2 xl:px-6";
const ICON = "grid size-8 place-items-center rounded-md text-ink3 hover:bg-surface2 hover:text-foreground";

/** Chip "Outros": os esportes com uma competição só, para a linha não quebrar. */
const OTHERS = -1;

function Toggle({ checked, title, dim, onChange }: { checked: boolean | "mixed"; title: string; dim?: boolean; onChange: () => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={title}
      title={title}
      onClick={onChange}
      className={cn("mx-auto grid size-8 place-items-center", dim && "opacity-40")}
    >
      <span className={cn("grid size-[18px] place-items-center rounded-full border", checked ? "border-accent bg-accent text-white" : "border-ink3")}>
        {checked === "mixed" ? <Minus size={11} weight="bold" /> : checked ? <Check size={11} weight="bold" /> : null}
      </span>
    </button>
  );
}

const onlyScore = <span className="col-span-3 text-center text-[12px] text-ink3">só placar</span>;

function Group({ sport, rows, shown, collapsed, onToggle, onDelete }: {
  sport: string;
  rows: ScannerTournament[];
  shown: ScannerTournament[];
  collapsed: boolean;
  onToggle: () => void;
  onDelete: (t: ScannerTournament) => void;
}) {
  const setFlag = useSetFlag();
  const flags = sport === FACTS_SPORT ? FLAGS : FLAGS.slice(0, 1);
  const scope = `${rows.length} ${rows.length === 1 ? "competição" : "competições"} de ${sport}`;
  return (
    <div>
      <div className={cn(GRID, "h-11 border-t border-line bg-surface2")}>
        <button type="button" onClick={onToggle} aria-expanded={!collapsed} className="flex h-full min-w-0 items-center gap-2 text-left">
          <CaretDown size={12} className={cn("shrink-0 text-ink3 transition-transform", collapsed && "-rotate-90")} />
          <SportIcon name={sport} size={16} className="shrink-0 text-ink2" />
          <span className="truncate text-[13px] font-semibold">{sport}</span>
          <span className="text-[12px] tabular-nums text-ink3">{rows.length}</span>
        </button>
        <span className="text-[12px] tabular-nums text-ink3">{gamesText(rows)}</span>
        {flags.map((f) => {
          const on = rows.filter((r) => r[f.key]).length;
          const all = on === rows.length;
          // Vale para o que existe hoje: competição nova entra com tudo ligado.
          const title = `${all ? "Desativar" : "Ativar"} ${f.label} nas ${scope}`;
          return (
            <Toggle
              key={f.key}
              checked={all ? true : on === 0 ? false : "mixed"}
              title={title}
              onChange={() => setFlag({ sportId: rows[0].sportId }, f.key, !all, `${f.label} ${all ? "desligado" : "ligado"} nas ${scope}`)}
            />
          );
        })}
        {sport !== FACTS_SPORT && onlyScore}
        <span />
      </div>
      {!collapsed && shown.map((t) => <Row key={t.id} t={t} onDelete={() => onDelete(t)} />)}
    </div>
  );
}

function Row({ t, onDelete }: { t: ScannerTournament; onDelete: () => void }) {
  const setFlag = useSetFlag();
  const [open, setOpen] = useState(false);
  const label = collectLabel(t);
  const warning = coverageWarning(t);
  const flags = t.sportName === FACTS_SPORT ? FLAGS : FLAGS.slice(0, 1);
  return (
    <>
      <div className={cn(GRID, "min-h-[50px] border-t border-line", open && "bg-soft")}>
        <div className="flex min-w-0 items-center gap-2">
          <span className={cn("truncate text-[14px] font-medium", !t.isActive && "text-ink3")}>{t.name}</span>
          <span className="text-[12px] tabular-nums text-ink3">#{t.id}</span>
          {warning && (
            <span title={warning} aria-label={warning} className="flex shrink-0">
              <Warning size={13} className="text-warning xl:hidden" />
              <span className="hidden xl:inline">
                <Badge tone="warn">sem cobertura</Badge>
              </span>
            </span>
          )}
        </div>
        <span title={collectTitle(t)} className={cn("flex min-w-0 cursor-help items-center gap-1.5 text-[12px] leading-tight tabular-nums xl:text-[13px]", label.alert ? "text-warning" : "text-ink2")}>
          {label.alert && <Warning size={13} />}
          {label.text}
        </span>
        {flags.map((f) => (
          <Toggle
            key={f.key}
            checked={t[f.key]}
            title={`${f.label} em ${t.name}: ${f.hint}`}
            // Sem coleta não há jogo para buscar dado extra.
            dim={f.key !== "isActive" && !t.isActive}
            onChange={() => setFlag({ id: t.id }, f.key, !t[f.key])}
          />
        ))}
        {t.sportName !== FACTS_SPORT && onlyScore}
        <div className="flex justify-end">
          <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={`Ver cobertura de dados de ${t.name}`} title="Ver cobertura de dados" className={cn(ICON, open && "text-accent-text")}>
            <Database size={16} />
          </button>
          <button type="button" onClick={onDelete} aria-label={`Excluir ${t.name}`} title="Excluir" className={cn(ICON, "hover:text-danger")}>
            <Trash size={16} />
          </button>
        </div>
      </div>
      {open && <CoveragePanel t={t} />}
    </>
  );
}

function NewTournamentDialog({ existing, onDone }: { existing: ScannerTournament[]; onDone: (created: boolean) => void }) {
  const form = useNewTournament(existing, onDone);
  return (
    <DeskModal open onClose={() => !form.pending && onDone(false)} title="Nova competição" subtitle="Entra na próxima coleta">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          form.submit();
        }}
      >
        <DeskModalBody>
          <label className="flex flex-col gap-1.5 text-[12px] text-ink2">
            Torneio no SofaScore
            <input autoFocus className={FIELD} value={form.raw} onChange={(e) => form.changeRaw(e.target.value)} placeholder="URL do torneio ou o id" aria-invalid={form.raw.trim() !== "" && (!form.id || !!form.dup)} />
          </label>
          <Note tone={form.hint[0]}>{form.hint[1]}</Note>
          <label className="flex flex-col gap-1.5 text-[12px] text-ink2">
            Nome
            <input className={FIELD} value={form.name} onChange={(e) => form.setName(e.target.value)} placeholder="Como aparece no app, ex.: NBA" />
          </label>
          <div className="flex flex-col gap-1.5 text-[12px] text-ink2">
            Esporte
            <Select value={form.sportId} onValueChange={form.setSportId}>
              <SelectTrigger aria-label="Esporte">
                <SelectValue placeholder="Escolha o esporte" />
              </SelectTrigger>
              <SelectContent>
                {form.sports.map((s) => (
                  <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </DeskModalBody>
        <DeskModalFooter>
          <button type="button" onClick={() => onDone(false)} disabled={form.pending} className={DK_SECONDARY}>Cancelar</button>
          <button type="submit" disabled={!form.ready || form.pending} className={DK_PRIMARY}>{form.submitLabel}</button>
        </DeskModalFooter>
      </form>
    </DeskModal>
  );
}

export function ScannerDesktop() {
  const { data, isPending, isError, refetch } = useAdminScanner();
  const remove = useDeleteAdminScanner();
  const setFlag = useSetFlag();
  const [search, setSearch] = useState("");
  const [sportId, setSportId] = useState<number | null>(null);
  const [status, setStatus] = useState<StatusId | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState<ScannerTournament | null>(null);
  const [adding, setAdding] = useState(false);

  const all = data ?? [];
  const sports = [...new Set(all.map((t) => t.sportName))]
    .map((name) => {
      const rows = all.filter((t) => t.sportName === name);
      return { id: rows[0].sportId, name, rows };
    })
    .sort((a, b) => b.rows.length - a.rows.length);
  const term = search.trim().toLowerCase();
  const statusTest = STATUS_FILTERS.find((f) => f.id === status)?.test;
  const matchSearch = (t: ScannerTournament) => !term || t.name.toLowerCase().includes(term) || String(t.id).includes(term);
  const visible = (t: ScannerTournament) => matchSearch(t) && (!statusTest || statusTest(t));
  // O chip mostra o que vai aparecer ao clicar; o grupo age sobre o esporte inteiro.
  const single = sports.filter((g) => g.rows.length === 1);
  const otherIds = new Set(single.length > 1 ? single.map((g) => g.id) : []);
  const inChip = (id: number, chip: number | null) => chip === null || (chip === OTHERS ? otherIds.has(id) : id === chip);
  const sportCount = (chip: number | null) => all.filter((t) => inChip(t.sportId, chip) && visible(t)).length;
  const inSport = all.filter((t) => matchSearch(t) && inChip(t.sportId, sportId));
  const groups = sports.filter((g) => inChip(g.id, sportId) && g.rows.some(visible));
  const chips = [
    ...sports.filter((g) => !otherIds.has(g.id)).map((g) => ({ value: g.id, label: g.name })),
    ...(otherIds.size ? [{ value: OTHERS, label: "Outros" }] : []),
  ];
  const summary = collectSummary(all);
  const lastRun = ageParts(summary.lastCheckAt);
  const filtered = !!term || sportId !== null || status !== null;

  const clearFilters = () => {
    setSearch("");
    setSportId(null);
    setStatus(null);
  };

  const confirmDelete = () => {
    if (!deleting) return;
    const t = deleting;
    remove.mutate(t.id, {
      onSuccess: () => actionToast.success({ title: `${t.name} excluída` }),
      onError: (err) => actionToast.error({ description: getErrorMessage(err, "Não foi possível excluir.") }),
    });
    setDeleting(null);
  };

  return (
    <AdminLayout
      actions={
        <>
          <label className={cn(DK_CONTROL, "w-[180px] cursor-text focus-within:border-accent hover:bg-transparent xl:w-[220px]")}>
            <MagnifyingGlass size={14} className="shrink-0 text-ink3" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nome ou id" aria-label="Buscar nome ou id" className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink3" />
          </label>
          <Select value={status ?? "all"} onValueChange={(v) => setStatus(v === "all" ? null : (v as StatusId))}>
            <SelectTrigger aria-label="Filtrar por status" className={cn(DK_CONTROL, "w-auto whitespace-nowrap", status && "border-accent")}>
              <span className="text-ink3">Status</span>
              <span>{STATUS_FILTERS.find((f) => f.id === status)?.label ?? "Todos"}</span>
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="all">Todos · {inSport.length}</SelectItem>
              {STATUS_FILTERS.map((f) => (
                <SelectItem key={f.id} value={f.id}>{f.label} · {inSport.filter(f.test).length}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <button type="button" onClick={() => setAdding(true)} disabled={!data} className={DK_PRIMARY}>
            <Plus size={14} weight="bold" /> Competição
          </button>
        </>
      }
    >
      <AdminCard label="Competições no scanner">
        <Chips
          label="Esporte"
          value={sportId}
          onChange={setSportId}
          options={[
            { value: null, label: "Todos", count: isPending ? undefined : sportCount(null) },
            ...chips.filter((c) => c.value === sportId || sportCount(c.value) > 0).map((c) => ({ value: c.value as number | null, label: c.label, count: sportCount(c.value) })),
          ]}
          trailing={
            data && (
              <span className="flex shrink-0 items-center gap-2 text-[12px] tabular-nums text-ink3">
                <span title={summary.lastCheckAt ? `Última coleta: ${formatSaoPaulo(summary.lastCheckAt)}` : undefined}>
                  {formatInt(summary.games)} jogos, {summary.empty} sem jogo, {summary.lastCheckAt ? `coleta há ${lastRun.value} ${lastRun.unit}` : "nunca coletado"}
                </span>
                {summary.problems > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setStatus("problem");
                      setSportId(null);
                    }}
                    className="flex items-center gap-1 text-warning hover:underline"
                  >
                    <Warning size={13} /> {summary.problems} {summary.problems === 1 ? "problema" : "problemas"}
                  </button>
                )}
                <LegendPopover />
              </span>
            )
          }
        />
        <div className={cn(GRID, "h-9 text-[11px] text-ink3 xl:text-[12px]")}>
          <span>Competição</span>
          <span>Próximos 30 dias</span>
          {FLAGS.map((f) => (
            <span key={f.key} title={f.hint} className="text-center">{f.label}</span>
          ))}
          <span />
        </div>
        {isPending ? (
          <AdminRowsSkeleton rows={10} height="h-[50px]" />
        ) : isError ? (
          <DeskError bare onRetry={() => void refetch()} />
        ) : groups.length === 0 ? (
          <DeskState
            bare
            icon={<Target size={22} />}
            title={filtered ? "Nenhuma competição com esses filtros" : "Nenhuma competição no scanner"}
            action={filtered ? <button type="button" onClick={clearFilters} className={DK_SECONDARY}>Limpar filtros</button> : undefined}
          />
        ) : (
          groups.map((g) => (
            <Group
              key={g.name}
              sport={g.name}
              rows={g.rows}
              shown={g.rows.filter(visible)}
              collapsed={collapsed.has(g.name)}
              onToggle={() =>
                setCollapsed((prev) => {
                  const next = new Set(prev);
                  if (!next.delete(g.name)) next.add(g.name);
                  return next;
                })
              }
              onDelete={setDeleting}
            />
          ))
        )}
      </AdminCard>

      {adding && (
        <NewTournamentDialog
          existing={all}
          onDone={(created) => {
            setAdding(false);
            // A nova entra sem jogos: limpa o filtro para ela aparecer.
            if (created) clearFilters();
          }}
        />
      )}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Excluir ${deleting?.name ?? ""}?`}
        description="Use só pra cadastro incorreto. Pra parar de coletar, desmarque Coleta. Excluir remove a configuração, e apostas pendentes em jogos desta competição voltam a buscar todos os dados."
        confirmLabel="Excluir"
        destructive
        alternative={{
          label: "Desmarcar Coleta",
          onClick: () => {
            if (!deleting) return;
            setFlag({ id: deleting.id }, "isActive", false, `Coleta desmarcada · ${deleting.name} fica pausada`);
            setDeleting(null);
          },
        }}
        onConfirm={confirmDelete}
      />
    </AdminLayout>
  );
}
