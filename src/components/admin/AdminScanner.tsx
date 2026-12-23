import { useState, type Dispatch, type SetStateAction } from "react";
import {
  CaretDown,
  Check,
  CheckCircle,
  Database,
  Info,
  LinkSimple,
  SlidersHorizontal,
  Trash,
  Warning,
  X,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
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
import { FilterChip } from "@/components/ui/filter-chips";
import { SearchField } from "@/components/ui/search-field";
import {
  useAdminScanner,
  useAdminScannerSample,
  useDeleteAdminScanner,
} from "@/hooks/queries/use-admin";
import { SportIcon } from "@/components/apostas/SportIcon";
import { BottomSheet } from "@/components/apostas/BottomSheet";
import { SportSheet } from "@/components/apostas/SportSheet";
import { SheetSelectField } from "@/components/apostas/SheetSelectField";
import { actionToast } from "@/lib/action-toast";
import { getErrorMessage } from "@/lib/api-error";
import { ageParts, formatSaoPaulo } from "@/lib/admin-health";
import {
  collectLabel,
  collectSummary,
} from "@/lib/scanner";
import {
  groupLabel,
  incidentLabel,
  playerLabel,
  statLabel,
} from "@/lib/scanner-labels";
import type { ScannerTournament } from "@/api/routes/get-admin";
import { cn } from "@/lib/utils";
import { formatInt } from "@/lib/format";

const COLUMN_HEAD = "text-[11px] font-medium uppercase tracking-wider opacity-40";

const LEGEND = [
  [
    "Próximos 30 dias",
    "Jogos encontrados na janela da coleta, ou o problema da última tentativa.",
  ],
  ["Coleta", "Busca jogos e placar. Desmarcar pausa a competição sem apagar nada."],
  ["Estatísticas", "Números do jogo: chutes, escanteios, cartões, faltas."],
  ["Lances", "Eventos do jogo: gols, cartões, substituições."],
  ["Jogadores", "Escalação e métricas por jogador."],
] as const;

const GRID =
  "sm:grid sm:items-center sm:gap-x-2 sm:grid-cols-[minmax(0,1fr)_210px_repeat(4,84px)_72px]";

const ICON_BUTTON =
  "w-11 h-11 sm:w-8 sm:h-8 flex items-center justify-center rounded-lg text-foreground/50 hover:text-foreground hover:bg-foreground/[0.07] transition";

const ORANGE = "text-[var(--dashboard-orange)]";
const ORANGE_BG =
  "bg-[color-mix(in_srgb,var(--dashboard-orange)_12%,transparent)]";

// Título de grupo no sheet de filtros do celular, o mesmo do de Usuários.
const SHEET_GROUP =
  "text-[11px] font-semibold uppercase tracking-[0.06em] text-muted";

function FlagBox({
  checked,
  label,
  title,
  dim,
  onChange,
}: {
  checked: boolean | "indeterminate";
  label: string;
  title: string;
  dim?: boolean;
  onChange: () => void;
}) {
  // No celular as colunas somem: o rótulo vai do lado do checkbox.
  return (
    <label
      className={cn(
        "flex items-center gap-2 h-11 sm:h-8 text-[12.5px] cursor-pointer sm:justify-center",
        dim && "opacity-40",
      )}
      title={title}
    >
      <Checkbox
        checked={checked}
        onCheckedChange={onChange}
        aria-label={title}
      />
      <span className="sm:hidden whitespace-nowrap">{label}</span>
    </label>
  );
}

const onlyScore = (
  <span className="col-span-3 self-center text-xs opacity-40 sm:text-center">
    só placar
  </span>
);

function SportHeader({
  sport,
  rows,
  collapsed,
  onToggle,
}: {
  sport: string;
  rows: ScannerTournament[];
  collapsed: boolean;
  onToggle: () => void;
}) {
  const setFlag = useSetFlag();
  const flags = sport === FACTS_SPORT ? FLAGS : FLAGS.slice(0, 1);
  const target = { sportId: rows[0].sportId };
  const scope = `${rows.length} ${rows.length === 1 ? "competição" : "competições"} de ${sport}`;

  return (
    <div
      className={cn(
        GRID,
        // Desktop: separador de categoria, com fundo mais forte e faixa de
        // destaque à esquerda, pra não se confundir com uma linha. Celular:
        // preso embaixo do header da página (68px) enquanto a lista rola, com
        // fundo sólido pra linha não aparecer por trás.
        "sticky top-[68px] z-10 sm:static flex items-center px-4 sm:px-6 h-12 sm:h-11 border-b sm:border-y border-border bg-card sm:bg-foreground/[0.06] sm:shadow-[inset_2px_0_0_var(--accent)]",
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={!collapsed}
        className="flex flex-1 sm:flex-none items-center gap-2.5 sm:gap-2 h-full sm:h-8 min-w-0 text-left justify-self-start"
      >
        <CaretDown
          size={12}
          className={cn(
            "hidden sm:block shrink-0 opacity-50 transition-transform",
            collapsed && "-rotate-90",
          )}
        />
        <SportIcon name={sport} size={16} className="shrink-0 opacity-60" />
        <span className="text-sm font-semibold truncate">{sport}</span>
        <span className="sm:hidden text-[12.5px] tabular-nums text-muted">
          {rows.length}
        </span>
        <span className="hidden sm:flex text-[11.5px] tabular-nums min-w-[22px] h-5 px-1.5 rounded-md bg-foreground/[0.07] opacity-70 items-center justify-center">
          {rows.length}
        </span>
        <span className="sm:hidden ml-auto text-[12.5px] tabular-nums text-muted">
          {gamesText(rows)}
        </span>
        {/* Pra cima aberto, pra baixo recolhido. */}
        <CaretDown
          size={13}
          className={cn(
            "sm:hidden shrink-0 text-muted transition-transform",
            !collapsed && "rotate-180",
          )}
        />
      </button>
      <span className="hidden sm:block text-[12.5px] tabular-nums opacity-45">
        {gamesText(rows)}
      </span>
      {/* No celular a ação em lote some: o cabeçalho só recolhe. */}
      <div className="hidden sm:contents">
        {flags.map((f) => {
          const on = rows.filter((r) => r[f.key]).length;
          const all = on === rows.length;
          // Ação sobre o que existe hoje: competição cadastrada depois entra com tudo ligado.
          const title = `${all ? "Desativar" : "Ativar"} ${f.label} nas ${scope}`;
          return (
            <FlagBox
              key={f.key}
              checked={all ? true : on === 0 ? false : "indeterminate"}
              label={f.short}
              title={title}
              onChange={() =>
                setFlag(
                  target,
                  f.key,
                  !all,
                  `${f.label} ${all ? "desligado" : "ligado"} nas ${scope}`,
                )
              }
            />
          );
        })}
        {sport !== FACTS_SPORT && onlyScore}
      </div>
      <span className="hidden sm:block" />
    </div>
  );
}

function Chip({
  used,
  missing,
  dim,
  title,
  children,
}: {
  used?: boolean;
  missing?: boolean;
  dim?: boolean;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      title={title}
      className={cn(
        "inline-flex items-center h-8 sm:h-[26px] px-2.5 rounded-md border text-[13px] sm:text-[12.5px] whitespace-nowrap",
        missing
          ? "border-dashed border-foreground/25 text-foreground/45"
          : used
            ? "border-accent/55 bg-accent/15 text-foreground"
            : "border-border text-foreground/60",
        dim && "opacity-45",
      )}
    >
      {children}
    </span>
  );
}

export function Note({
  tone,
  children,
}: {
  tone: "ok" | "warn" | "info";
  children: React.ReactNode;
}) {
  const Icon = tone === "ok" ? CheckCircle : tone === "warn" ? Warning : Info;
  return (
    <span
      className={cn(
        "flex gap-1.5 text-[12.5px] leading-snug",
        tone === "ok" && "text-success",
        tone === "warn" && ORANGE,
        tone === "info" && "text-foreground/55",
      )}
    >
      <Icon size={14} className="shrink-0 mt-px" />
      <span>{children}</span>
    </span>
  );
}

/** "Dá pra liquidar?": o que o motor precisa e esta liga não entregou. */
// Amostra é um jogo só, e o SofaScore omite estatística zerada: chave ausente
// numa seção que veio pode ser zero naquele jogo, não falta de cobertura. Só a
// seção inteira vazia é falta certa.
function Diagnosis({
  on,
  missing,
  available,
  label,
}: {
  on: boolean;
  missing?: string[];
  available: number;
  label: (key: string) => string;
}) {
  if (!on)
    return (
      <Note tone="warn">
        scanner desligado: a conferência não recebe estes dados
      </Note>
    );
  if (!missing) return null;
  if (available === 0)
    return (
      <Note tone="warn">
        sem cobertura: a conferência não liquida estes mercados nesta liga
      </Note>
    );
  if (missing.length === 0)
    return <Note tone="ok">tudo que a conferência precisa</Note>;
  return (
    <Note tone="info">
      não vieram neste jogo (pode ter sido zero): {missing.map(label).join(", ")}
    </Note>
  );
}

// Lances que o motor lê: gols (ordem, primeiro/último), pênaltis e cartões
// (vermelho no jogo, pontos de cartão do time e do jogador).
const USED_INCIDENTS = new Set([
  "goal/regular",
  "goal/penalty",
  "goal/ownGoal",
  "inGamePenalty",
  "card/yellow",
  "card/red",
  "card/yellowRed",
]);

type CoverageItem = { key: string; label: string; used: boolean; title?: string };
type CoverageSection = {
  title: string;
  unit: string;
  extra?: string | false | null;
  on: boolean;
  items: CoverageItem[];
  missing?: string[];
  available: number;
  missingLabel: (key: string) => string;
};

/**
 * Cobertura de dados: o que o SofaScore entrega pra competição (amostra.py,
 * um jogo encerrado), o que o scanner busca (flags da linha) e o que a
 * conferência automática usa. Três coisas diferentes, separadas na tela.
 */
export function CoveragePanel({ t }: { t: ScannerTournament }) {
  const { data, isPending, isError } = useAdminScannerSample(t.id, true);
  const [mode, setMode] = useState<"used" | "all" | null>(null);
  const box = (children: React.ReactNode) => (
    <div className="px-4 py-4 sm:pl-[52px] sm:pr-6 border-b border-border shadow-[inset_2px_0_0_color-mix(in_srgb,var(--accent)_45%,transparent)] bg-foreground/[0.03] space-y-3.5 text-sm">
      {children}
    </div>
  );
  if (isPending)
    return box(
      [0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-12 rounded-lg" delay={i * 60} />
      )),
    );
  if (isError)
    return box(
      <p className="opacity-60">Não foi possível carregar a cobertura.</p>,
    );
  const s = data.sample;
  if (!s)
    return box(
      <p className="opacity-60">
        Sem amostra ainda: rode jobs/sofascore/amostra.py.
      </p>,
    );
  if (!s.event)
    return box(
      <p className="opacity-60">
        Nenhum jogo encerrado nas duas últimas temporadas.
      </p>,
    );

  const football = t.sportName === FACTS_SPORT;
  const { home, away } = s.event;
  const players = s.lineups?.keys ?? [];
  const all: CoverageSection[] = [
    {
      title: "Estatísticas do jogo",
      unit: "estatísticas",
      on: t.statistics,
      items: (s.statistics ?? []).map((i) => ({
        key: i.key,
        label: statLabel(i.key, i.name),
        used: i.used,
        title: `${home}: ${String(i.home)} · ${away}: ${String(i.away)} (${groupLabel(i.group)})`,
      })),
      missing: s.missing?.statistics,
      available: s.statistics?.length ?? 0,
      missingLabel: (k) => statLabel(k, k),
    },
    {
      title: "Lances",
      unit: "tipos",
      on: t.incidents,
      items: Object.entries(s.incidents ?? {}).map(([tipo, n]) => ({
        key: tipo,
        label: `${incidentLabel(tipo)} · ${n}`,
        used: USED_INCIDENTS.has(tipo),
        title: `${n} no jogo`,
      })),
      available: Object.keys(s.incidents ?? {}).length,
      missingLabel: incidentLabel,
    },
    {
      title: "Jogadores",
      unit: "métricas",
      extra:
        s.lineups &&
        `${s.lineups.players} jogadores · escalação ${s.lineups.confirmed ? "confirmada" : "não confirmada"}`,
      on: t.lineups,
      items: players.map((k) => ({
        key: k.key,
        label: playerLabel(k.key),
        used: k.used,
        title: `Exemplo no jogo: ${k.example}`,
      })),
      missing: s.missing?.lineups,
      available: s.lineups?.confirmed ? players.length : 0,
      missingLabel: playerLabel,
    },
  ];
  // Fora do futebol o scanner não busca nada disso: mostra só o que veio.
  const sections = football ? all : all.filter((x) => x.items.length);
  const usedCount = (items: CoverageItem[]) =>
    items.filter((i) => i.used).length;
  // Abre no que a conferência usa; sem nada usado (fora do futebol), abre em tudo.
  const effective =
    mode ?? (sections.some((x) => usedCount(x.items)) ? "used" : "all");

  return box(
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex-1 min-w-0 space-y-1">
          <p className={COLUMN_HEAD}>Cobertura de dados</p>
          <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="hidden sm:inline text-[13px] opacity-55">
              Jogo de amostra
            </span>
            <span className="text-[15px] font-medium tabular-nums">
              {home} {s.event.score} {away} · {formatSaoPaulo(s.event.startAt)}
            </span>
            <span className="text-xs opacity-45">
              amostrado em {formatSaoPaulo(data.sampleAt)}
            </span>
          </p>
        </div>
        <div
          className="flex p-[3px] gap-[3px] rounded-lg border border-border"
          role="radiogroup"
        >
          {(
            [
              ["used", "Só os utilizados"],
              ["all", "Todos disponíveis"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={effective === id}
              onClick={() => setMode(id)}
              className={cn(
                "flex-1 sm:flex-none h-10 sm:h-7 px-3 rounded-md border text-[13.5px] sm:text-[12.5px] whitespace-nowrap transition-colors",
                effective === id
                  ? "border-foreground/10 bg-foreground/[0.1] text-foreground"
                  : "border-transparent text-foreground/55 hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs">
        <span className="flex items-center gap-2">
          <span className="h-5 px-1.5 rounded-md border border-border text-[11px] text-foreground/60 flex items-center">
            Aa
          </span>
          <span className="opacity-60">o SofaScore oferece</span>
        </span>
        <span className="flex items-center gap-2">
          <span className="w-4 h-4 rounded bg-success text-success-foreground flex items-center justify-center">
            <Check size={11} weight="bold" />
          </span>
          <span className="opacity-60">o scanner busca (caixa na linha)</span>
        </span>
        <span className="flex items-center gap-2">
          <span className="h-5 px-1.5 rounded-md border border-accent/60 bg-accent/20 text-[11px] flex items-center">
            Aa
          </span>
          <span className="opacity-60">a conferência automática usa</span>
        </span>
      </div>

      {!football && (
        <div className="flex gap-2.5 rounded-lg bg-foreground/[0.05] px-3 py-2.5 text-[13px] text-foreground/60">
          <Info size={16} className="shrink-0 mt-px" />
          O SofaScore oferece estes dados, mas em {t.sportName} o scanner
          coleta só o placar. Nada aqui chega à conferência.
        </div>
      )}

      {sections.map((sec) => {
        const on = football && t.isActive && sec.on;
        const used = usedCount(sec.items);
        const list =
          effective === "all" ? sec.items : sec.items.filter((i) => i.used);
        const missing = sec.available ? (sec.missing ?? []) : [];
        const hidden = effective === "used" ? sec.items.length - used : 0;
        return (
          <div
            key={sec.title}
            className="grid gap-3 sm:grid-cols-[240px_minmax(0,1fr)] sm:gap-6 pt-3.5 border-t border-border/60"
          >
            <div className="space-y-2">
              <p className="text-[13.5px] font-medium">{sec.title}</p>
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-[12.5px] tabular-nums">
                <dt className="opacity-45">SofaScore oferece</dt>
                <dd>
                  {sec.items.length} {sec.unit}
                  {sec.extra && ` · ${sec.extra}`}
                </dd>
                <dt className="opacity-45">Scanner busca</dt>
                <dd
                  className={cn(
                    "flex items-center gap-1.5",
                    on ? "text-success" : "text-foreground/55",
                  )}
                >
                  <span
                    className={cn(
                      "w-1.5 h-1.5 rounded-full shrink-0",
                      on ? "bg-success" : "bg-foreground/25",
                    )}
                  />
                  {football ? (on ? "ligado" : "desligado") : "só placar"}
                </dd>
                <dt className="opacity-45">Conferência usa</dt>
                <dd className="text-accent">
                  {used} de {sec.items.length}
                </dd>
              </dl>
              {football && (
                <Diagnosis
                  on={on}
                  missing={sec.missing}
                  available={sec.available}
                  label={sec.missingLabel}
                />
              )}
            </div>
            <div className="flex flex-wrap content-start gap-1.5 min-w-0">
              {list.map((i) => (
                <Chip
                  key={i.key}
                  used={i.used}
                  dim={football && !on}
                  title={i.title}
                >
                  {i.label}
                </Chip>
              ))}
              {missing.map((k) => (
                <Chip
                  key={k}
                  missing
                  title="O SofaScore omite estatística zerada: pode ter sido zero neste jogo."
                >
                  {sec.missingLabel(k)} · não veio
                </Chip>
              ))}
              {hidden > 0 && (
                <button
                  type="button"
                  onClick={() => setMode("all")}
                  className="h-8 sm:h-[26px] px-2.5 rounded-md text-[12.5px] text-foreground/55 hover:text-foreground hover:bg-foreground/[0.05] transition"
                >
                  +{hidden} oferecidos, não usados
                </button>
              )}
              {!list.length && !missing.length && !hidden && (
                <span className="h-[26px] flex items-center text-[12.5px] opacity-45">
                  {sec.items.length
                    ? "Nenhum item usado pela conferência."
                    : "O SofaScore não trouxe nada nesta seção."}
                </span>
              )}
            </div>
          </div>
        );
      })}

      <p className="text-xs opacity-45">
        Passe o mouse num chip pra ver o valor no jogo de amostra.
      </p>
    </>,
  );
}

function TournamentRow({
  t,
  onDelete,
}: {
  t: ScannerTournament;
  onDelete: () => void;
}) {
  const setFlag = useSetFlag();
  const [open, setOpen] = useState(false);
  const label = collectLabel(t);
  const flags = t.sportName === FACTS_SPORT ? FLAGS : FLAGS.slice(0, 1);
  const warning = coverageWarning(t);
  const quiet = !t.isActive || !t.lastCheckAt || t.lastEvents === 0;

  return (
    <>
      <div
        className={cn(
          GRID,
          "relative flex flex-col gap-0.5 px-4 sm:px-6 pt-2.5 pb-1 sm:py-0 sm:h-[50px] border-b border-border/60",
          open && "bg-accent/[0.06]",
        )}
      >
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0 pr-24 sm:pr-0 sm:flex-nowrap">
          <span className="text-[15px] sm:text-sm font-medium sm:truncate">
            {t.name}
          </span>
          <span className="text-xs tabular-nums opacity-40">#{t.id}</span>
          {warning && (
            <span
              className={cn(
                "shrink-0 inline-flex items-center gap-1 h-5 px-1.5 rounded-md text-[11.5px]",
                ORANGE,
                ORANGE_BG,
              )}
              title={warning}
            >
              <Warning size={12} /> sem cobertura
            </span>
          )}
        </div>
        <span
          className={cn(
            "flex items-center gap-1.5 text-[13px] sm:text-[13.5px] tabular-nums cursor-help whitespace-nowrap",
            label.alert
              ? ORANGE
              : quiet
                ? "text-foreground/55"
                : "text-foreground/55 sm:text-foreground",
          )}
          title={collectTitle(t)}
        >
          {label.alert && <Warning size={14} />}
          {label.text}
        </span>
        <div className="grid grid-cols-4 gap-1 -mx-1.5 mt-1 sm:mx-0 sm:mt-0 sm:contents">
          {flags.map((f) => (
            <FlagBox
              key={f.key}
              checked={t[f.key]}
              label={f.short}
              title={`${f.label} em ${t.name}: ${f.hint}`}
              // Sem coleta não há jogo pra buscar dado extra: a caixa fica, apagada.
              dim={f.key !== "isActive" && !t.isActive}
              onChange={() => setFlag({ id: t.id }, f.key, !t[f.key])}
            />
          ))}
          {t.sportName !== FACTS_SPORT && onlyScore}
        </div>
        <div className="absolute right-2 top-1 sm:static flex justify-end gap-0.5 sm:-mr-1.5">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className={cn(
              ICON_BUTTON,
              open && "bg-accent/20 text-accent hover:bg-accent/25 hover:text-accent",
            )}
            aria-expanded={open}
            aria-label={`Ver cobertura de dados de ${t.name}`}
            title="Ver cobertura de dados"
          >
            <Database size={17} />
          </button>
          <button
            type="button"
            onClick={onDelete}
            className={cn(
              ICON_BUTTON,
              "hover:text-danger hover:bg-danger/10",
            )}
            aria-label={`Excluir ${t.name}`}
            title="Excluir"
          >
            <Trash size={17} />
          </button>
        </div>
      </div>
      {open && <CoveragePanel t={t} />}
    </>
  );
}

const FIELD_LABEL = "text-sm font-medium text-zinc-300";

/**
 * Celular: o + do header abre o cadastro numa folha. O esporte é um select
 * (a lista com ícones do form de aposta): são 13 esportes, chips não cabem.
 */
function NewTournamentSheet({
  open,
  existing,
  onDone,
}: {
  open: boolean;
  existing: ScannerTournament[];
  onDone: (created: boolean) => void;
}) {
  const form = useNewTournament(existing, onDone);
  const [sportOpen, setSportOpen] = useState(false);
  // Cada abertura começa do zero: o rascunho de um cadastro cancelado não volta.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) form.reset();
  }
  const [tone, text] = form.hint;

  return (
    <BottomSheet
      open={open}
      onOpenChange={(next) => !next && !form.pending && onDone(false)}
      title="Nova competição"
      footer={
        <Button
          size="lg"
          // Desabilitado fica neutro, não azul apagado: o texto diz o que falta.
          // Salvando continua azul, com o spinner.
          className={cn("w-full", !form.pending && "disabled:opacity-100 disabled:bg-foreground/[0.06] disabled:text-zinc-500")}
          disabled={!form.ready}
          loading={form.pending}
          onClick={form.submit}
        >
          {form.submitLabel}
        </Button>
      }
    >
      <div className="pb-4 flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <label htmlFor="scanner-new-id" className={FIELD_LABEL}>
            Torneio no SofaScore
          </label>
          <div className="relative">
            <LinkSimple
              size={17}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
            />
            <Input
              id="scanner-new-id"
              value={form.raw}
              onChange={(e) => form.changeRaw(e.target.value)}
              placeholder="Cole a URL ou digite o id"
              autoComplete="off"
              aria-invalid={form.raw.trim() !== "" && (!form.id || !!form.dup)}
              className="min-h-12 rounded-lg pl-10"
            />
          </div>
          {tone === "info" ? (
            <p className="text-[12.5px] leading-snug text-zinc-500">{text}</p>
          ) : (
            <Note tone={tone}>{text}</Note>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="scanner-new-name" className={FIELD_LABEL}>
            Nome
          </label>
          <Input
            id="scanner-new-name"
            value={form.name}
            onChange={(e) => form.setName(e.target.value)}
            placeholder="Como aparece no app, ex.: NBA"
            autoComplete="off"
            className="min-h-12 rounded-lg"
          />
        </div>
        <div className="flex flex-col gap-2">
          <span className={FIELD_LABEL}>Esporte</span>
          <SheetSelectField
            summary={form.sportName ?? ""}
            placeholder="Escolha o esporte"
            onOpen={() => setSportOpen(true)}
            leading={
              form.sportName && (
                <SportIcon
                  name={form.sportName}
                  className="text-zinc-400 shrink-0"
                />
              )
            }
            className="min-h-12 rounded-lg"
          />
        </div>
      </div>
      {/* Dentro da folha: o sheet aninhado do vaul precisa do Drawer pai. */}
      <SportSheet
        multiple={false}
        open={sportOpen}
        onOpenChange={setSportOpen}
        sports={form.sports}
        selected={form.sportId ? [Number(form.sportId)] : []}
        onChange={(ids) => form.setSportId(String(ids[0]))}
      />
    </BottomSheet>
  );
}

/** "Última coleta há 15 dias": o dia por extenso, hora e minuto abreviados. */
function lastRunText(lastCheckAt: string | null): string {
  if (!lastCheckAt) return "nunca coletado";
  const { value, unit } = ageParts(lastCheckAt);
  return `última coleta há ${value} ${unit === "d" ? "dias" : unit}`;
}

/**
 * Celular: "última coleta" e "N problemas" numa linha só. Com problema ela é
 * o atalho do filtro Problemas (tocar de novo volta pra todas); sem, só informa.
 */
function StatusLine({
  problems,
  shown,
  lastCheckAt,
  showing,
  onToggle,
}: {
  problems: number;
  /** Linhas na lista agora: com busca ou esporte junto, são menos que `problems`. */
  shown: number;
  lastCheckAt: string | null;
  showing: boolean;
  onToggle: () => void;
}) {
  if (problems === 0) {
    return (
      <div className="h-11 px-3 rounded-[10px] border border-border flex items-center gap-2.5 text-[13px] tabular-nums">
        <span className="w-1.5 h-1.5 rounded-full bg-success shrink-0" />
        <span className="truncate">
          <span className="text-success">Tudo OK</span> · {lastRunText(lastCheckAt)}
        </span>
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={showing}
      className={cn(
        "w-full h-11 px-3 rounded-[10px] border flex items-center gap-2.5 text-left transition-colors",
        showing
          ? "border-[color-mix(in_srgb,var(--dashboard-orange)_45%,transparent)] bg-[color-mix(in_srgb,var(--dashboard-orange)_10%,transparent)]"
          : "border-[color-mix(in_srgb,var(--dashboard-orange)_22%,transparent)] bg-[color-mix(in_srgb,var(--dashboard-orange)_5%,transparent)]",
      )}
    >
      <Warning size={15} className={cn("shrink-0", ORANGE)} />
      <span className="flex-1 min-w-0 truncate text-[13px] tabular-nums">
        {showing
          ? `Mostrando só ${shown === 1 ? "a" : "as"} ${formatInt(shown)} com problema`
          : `${formatInt(problems)} com problema · ${lastRunText(lastCheckAt)}`}
      </span>
      <span className={cn("shrink-0 text-[13px] font-medium", ORANGE)}>
        {showing ? "Ver todas" : "Ver"}
      </span>
    </button>
  );
}

/** Filtro ligado, embaixo da busca: o X tira só ele. */
function ActiveFilter({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <button
      type="button"
      onClick={onClear}
      aria-label={`Tirar filtro ${label}`}
      // 30px de altura visual; o after estende o toque.
      className="relative h-[30px] pl-[11px] pr-2 rounded-full border border-accent/60 bg-accent/15 text-accent-text text-[12.5px] flex items-center gap-1.5 after:absolute after:inset-x-0 after:-inset-y-1.5"
    >
      {label}
      <X size={11} />
    </button>
  );
}

/** O que cada coluna significa: fica num (i) em vez de texto fixo ocupando o topo. */
export function LegendPopover() {
  return (
    <Popover>
      <PopoverTrigger
        className="inline-flex items-center justify-center align-middle ml-1.5 w-7 h-7 rounded-md text-foreground/55 hover:text-foreground hover:bg-foreground/[0.06] transition"
        aria-label="Legenda das colunas"
        title="Legenda das colunas"
      >
        <Info size={17} />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[min(420px,calc(100vw-32px))] space-y-2.5"
      >
        <p className={COLUMN_HEAD}>Legenda das colunas</p>
        {LEGEND.map(([k, v]) => (
          <div
            key={k}
            className="grid grid-cols-[120px_minmax(0,1fr)] gap-3 text-[13px] leading-snug"
          >
            <span className="font-medium">{k}</span>
            <span className="opacity-60">{v}</span>
          </div>
        ))}
        <p className="pt-2 border-t border-border text-[12.5px] opacity-60">
          Fora do futebol, o scanner coleta só o placar.
        </p>
      </PopoverContent>
    </Popover>
  );
}

export function AdminScanner({
  adding,
  setAdding,
}: {
  adding: boolean;
  setAdding: Dispatch<SetStateAction<boolean>>;
}) {
  const { data, isPending, isError, refetch } = useAdminScanner();
  const remove = useDeleteAdminScanner();
  const setFlag = useSetFlag();
  const [search, setSearch] = useState("");
  // Null = todos. Um esporte por vez, nos chips do desktop e no sheet do celular.
  const [sportId, setSportId] = useState<number | null>(null);
  const [status, setStatus] = useState<StatusId | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState<ScannerTournament | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const all = data ?? [];
  const sports = [...new Set(all.map((t) => t.sportName))].map((name) => {
    const rows = all.filter((t) => t.sportName === name);
    return { id: rows[0].sportId, name, rows };
  });
  const term = search.trim().toLowerCase();
  const statusTest = STATUS_FILTERS.find((f) => f.id === status)?.test;
  const matchSearch = (t: ScannerTournament) =>
    !term || t.name.toLowerCase().includes(term) || String(t.id).includes(term);
  const visible = (t: ScannerTournament) =>
    matchSearch(t) && (!statusTest || statusTest(t));
  const inSportFilter = (id: number) => sportId === null || sportId === id;
  // Contagens seguem os outros filtros: chip mostra o que vai aparecer ao clicar.
  const sportCount = (id: number | null) =>
    all.filter((t) => (id === null || t.sportId === id) && visible(t)).length;
  const inSport = all.filter((t) => matchSearch(t) && inSportFilter(t.sportId));
  // O cabeçalho do grupo age e conta sobre o esporte inteiro; busca e estado só escondem linhas.
  const groups = sports
    .filter((g) => inSportFilter(g.id))
    .filter((g) => g.rows.some(visible));
  // Chips: mais competições primeiro; esporte zerado pelos outros filtros
  // some, a não ser que esteja marcado.
  const sportOptions = [...sports]
    .sort((a, b) => b.rows.length - a.rows.length)
    .filter((g) => g.id === sportId || sportCount(g.id) > 0);
  const sportName = sports.find((g) => g.id === sportId)?.name;
  const summary = collectSummary(all);
  const filtered = !!term || sportId !== null || status !== null;
  const statusLabel =
    STATUS_FILTERS.find((f) => f.id === status)?.label ?? "Todos";
  // O que a lista mostra com os filtros de agora: o "Ver N" do sheet.
  const shown = inSport.filter(visible).length;

  // Celular: cada filtro ligado vira um chip removível embaixo da busca.
  const activeFilters: { label: string; clear: () => void }[] = [];
  if (status)
    activeFilters.push({ label: statusLabel, clear: () => setStatus(null) });
  if (sportName)
    activeFilters.push({ label: sportName, clear: () => setSportId(null) });

  const clearFilters = () => {
    setSearch("");
    setSportId(null);
    setStatus(null);
  };

  const finishAdding = (created: boolean) => {
    setAdding(false);
    // A nova entra sem jogos: limpa o filtro pra ela aparecer.
    if (created) clearFilters();
  };

  const showProblems = () => {
    setStatus("problem");
    setSportId(null);
  };

  const toggleGroup = (name: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (!next.delete(name)) next.add(name);
      return next;
    });

  const confirmDelete = () => {
    if (!deleting) return;
    const t = deleting;
    remove.mutate(t.id, {
      onSuccess: () => actionToast.success({ title: `${t.name} excluída` }),
      onError: (err) =>
        actionToast.error({
          description: getErrorMessage(err, "Não foi possível excluir."),
        }),
    });
    setDeleting(null);
  };

  const pauseInstead = () => {
    if (!deleting) return;
    setFlag(
      { id: deleting.id },
      "isActive",
      false,
      `Coleta desmarcada · ${deleting.name} fica pausada`,
    );
    setDeleting(null);
  };

  const body = isPending ? (
    <div className="p-4 space-y-2">
      {Array.from({ length: 8 }).map((_, i) => (
        <Skeleton key={i} className="h-10 rounded-lg" delay={i * 60} />
      ))}
    </div>
  ) : isError ? (
    <EmptyState
      bare
      title="Não foi possível carregar o scanner"
      action={
        <Button variant="secondary" size="sm" onClick={() => void refetch()}>
          Tentar de novo
        </Button>
      }
    />
  ) : (
    <>
      {groups.length === 0 ? (
        <EmptyState
          bare
          title={
            filtered
              ? "Nenhuma competição com esses filtros"
              : "Nenhuma competição no scanner"
          }
          action={
            filtered && (
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                Limpar filtros
              </Button>
            )
          }
        />
      ) : (
        groups.map((g) => (
          <div key={g.name}>
            <SportHeader
              sport={g.name}
              rows={g.rows}
              collapsed={collapsed.has(g.name)}
              onToggle={() => toggleGroup(g.name)}
            />
            {!collapsed.has(g.name) &&
              g.rows
                .filter(visible)
                .map((t) => (
                  <TournamentRow
                    key={t.id}
                    t={t}
                    onDelete={() => setDeleting(t)}
                  />
                ))}
          </div>
        ))
      )}
    </>
  );

  const deleteDialog = (
    <ConfirmDialog
      open={deleting !== null}
      onOpenChange={(open) => !open && setDeleting(null)}
      title={`Excluir ${deleting?.name ?? ""}?`}
      description="Use só pra cadastro incorreto. Pra parar de coletar, desmarque Coleta. Excluir remove a configuração, e apostas pendentes em jogos desta competição voltam a buscar todos os dados."
      confirmLabel="Excluir"
      destructive
      alternative={{ label: "Desmarcar Coleta", onClick: pauseInstead }}
      onConfirm={confirmDelete}
    />
  );

  // Só o celular: o desktop é o ScannerDesktop. O título e o + ficam no header
  // da página; aqui a linha de status, a busca com filtros e a lista.
  const lastRunLine = lastRunText(summary.lastCheckAt);
  return (
      <>
        <div className="-mx-4 -mt-1 px-4 pb-3 space-y-2.5 border-b border-border">
          {data && (
            <StatusLine
              problems={summary.problems}
              shown={shown}
              lastCheckAt={summary.lastCheckAt}
              showing={status === "problem"}
              onToggle={() =>
                status === "problem" ? setStatus(null) : showProblems()
              }
            />
          )}
          <div className="flex gap-2">
            <SearchField
              value={search}
              onChange={setSearch}
              placeholder="Buscar nome ou id"
              className="flex-1 min-w-0"
            />
            <FilterChip
              active={activeFilters.length > 0}
              icon={SlidersHorizontal}
              aria-label={
                activeFilters.length
                  ? `Filtros, ${activeFilters.length} ativos`
                  : "Filtros"
              }
              onClick={() => setFiltersOpen(true)}
              className="h-11 min-w-11 rounded-xl justify-center"
            >
              {activeFilters.length || null}
            </FilterChip>
          </div>
          {activeFilters.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {activeFilters.map((f) => (
                <ActiveFilter key={f.label} label={f.label} onClear={f.clear} />
              ))}
            </div>
          )}
        </div>

        <div className="-mx-4">{body}</div>

        <NewTournamentSheet
          open={adding}
          existing={all}
          onDone={finishAdding}
        />

        <BottomSheet
          open={filtersOpen}
          onOpenChange={setFiltersOpen}
          title="Filtros"
          // Fecha pelo "Ver N" embaixo, pelo arrasto ou tocando fora.
          hideClose
          action={
            <Button
              variant="ghost"
              className="h-11 px-3"
              onClick={() => {
                setStatus(null);
                setSportId(null);
              }}
            >
              Limpar
            </Button>
          }
          footer={
            <Button
              size="lg"
              className="w-full"
              onClick={() => setFiltersOpen(false)}
            >
              Ver {formatInt(shown)} {shown === 1 ? "competição" : "competições"}
            </Button>
          }
        >
          <div className="pb-3 flex flex-col gap-[18px]">
            <div className="flex flex-col gap-2">
              <span className={SHEET_GROUP}>Status</span>
              <div className="flex flex-wrap gap-1.5">
                {[{ id: null, label: "Todos" }, ...STATUS_FILTERS].map((o) => (
                  <FilterChip
                    key={o.label}
                    size="lg"
                    active={status === o.id}
                    onClick={() => setStatus(o.id)}
                  >
                    {o.label}
                  </FilterChip>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <span className={SHEET_GROUP}>Esporte</span>
              <div className="flex flex-wrap gap-1.5">
                <FilterChip
                  size="lg"
                  active={sportId === null}
                  onClick={() => setSportId(null)}
                >
                  Todos
                </FilterChip>
                {sportOptions.map((g) => (
                  <FilterChip
                    key={g.id}
                    size="lg"
                    active={sportId === g.id}
                    onClick={() => setSportId(g.id)}
                  >
                    {g.name}
                  </FilterChip>
                ))}
              </div>
            </div>
            {/* Os contadores saíram do topo: zerados, só ocupavam espaço lá. */}
            <p className="pt-1 text-[12.5px] text-muted tabular-nums">
              {lastRunLine[0].toUpperCase() + lastRunLine.slice(1)} ·{" "}
              {formatInt(summary.games)} jogos coletados · {summary.empty} sem
              jogos
            </p>
          </div>
        </BottomSheet>

        {deleteDialog}
      </>
  );
}
