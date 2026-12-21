import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { formatMoney, kickoffParts, formatOdd, houseDisplayName } from "@/lib/format";
import { pendingAccounts } from "@/lib/tip-accounts";
import type { TipItem, TipStatus } from "@/api/routes/get-tips";

// Uma definição de colunas só, usada pelo cabeçalho e pelas linhas — mesmo
// arranjo de BetRowDesktop. O evento vem primeiro e o início logo depois: na
// fila sem horário a coluna de início fica vazia sem empurrar o evento.
// Status só fora da fila pendente (nela é sempre "Pendente").
const tipGrid = (showStatus: boolean, showStart: boolean) =>
  cn(
    "grid items-center gap-4",
    showStart
      ? showStatus
        ? "grid-cols-[minmax(0,1fr)_80px_108px_56px_96px_96px]"
        : "grid-cols-[minmax(0,1fr)_80px_108px_56px_96px]"
      : showStatus
        ? "grid-cols-[minmax(0,1fr)_108px_56px_96px_96px]"
        : "grid-cols-[minmax(0,1fr)_108px_56px_96px]",
  );

const statusMeta: Record<TipStatus, { label: string; variant: "pending" | "won" | "canceled" }> = {
  pending: { label: "Pendente", variant: "pending" },
  planilhada: { label: "Planilhada", variant: "won" },
  caiu: { label: "Caiu", variant: "canceled" },
};

export function TipColumnHeaderDesktop({
  selectAll,
  selectionMode,
  showStatus = false,
  showStart = true,
}: {
  /** Checkbox de "selecionar todas" na coluna de seleção (no lugar da linha à parte). */
  selectAll?: { checked: boolean | "indeterminate"; onToggle: () => void; count: number };
  /** Fora do modo de seleção a coluna fica reservada, mas vazia (igual Apostas). */
  selectionMode?: boolean;
  showStatus?: boolean;
  showStart?: boolean;
}) {
  return (
    <div className="flex items-center border-b border-border py-2.5">
      {selectAll && (
        <div className={cn("flex w-10 shrink-0 justify-center transition-opacity", !selectionMode && "pointer-events-none opacity-0")}>
          <Checkbox
            tabIndex={selectionMode ? 0 : -1}
            checked={selectAll.checked}
            onCheckedChange={selectAll.onToggle}
            aria-label={`Selecionar todas (${selectAll.count})`}
            title={`Selecionar todas (${selectAll.count}) · Shift + clique seleciona um intervalo`}
          />
        </div>
      )}
      <div className={cn(tipGrid(showStatus, showStart), "flex-1 px-3 text-[11px] font-medium uppercase tracking-wider text-muted")}>
        <span>Evento</span>
        {showStart && <span>Início</span>}
        <span>Casa</span>
        <span className="text-right">Odd</span>
        <span className="text-right">Stake</span>
        {showStatus && <span>Status</span>}
      </div>
    </div>
  );
}

/**
 * Só o essencial na coluna: a hora quando o jogo é hoje, o dia quando é outro
 * ("Amanhã", "06/12") e "—" sem horário. O relativo ("em 25 min", "começou
 * há 2h") fica no painel da direita.
 */
function TipStartCell({ eventStartAt }: { eventStartAt: string | null }) {
  if (!eventStartAt) return <span className="text-sm text-zinc-500">—</span>;
  const { dia, hora, eHoje } = kickoffParts(eventStartAt);
  return (
    <span className="truncate text-sm tabular-nums text-zinc-300" title={`${dia} ${hora}`}>
      {eHoje ? hora : dia}
    </span>
  );
}

export function TipRowDesktop({
  tip,
  selected,
  onSelect,
  checked,
  onToggle,
  selectionMode,
  showStatus = false,
  showStart = true,
}: {
  tip: TipItem;
  selected: boolean;
  onSelect: () => void;
  checked?: boolean;
  onToggle?: (shiftKey: boolean) => void;
  /** Alguma tip marcada: clique na linha marca/desmarca em vez de abrir o painel. */
  selectionMode?: boolean;
  showStatus?: boolean;
  showStart?: boolean;
}) {
  const status = statusMeta[tip.status];
  const missing = pendingAccounts(tip);

  return (
    // Marcada pra lote: mesmo padrão das linhas de Apostas — fundo azul leve
    // cobrindo a linha inteira (checkbox incluso), sem contorno nem barra, e o
    // checkbox como indicador principal. Seleção clara, não dominante.
    <div
      className={cn(
        "group flex items-center rounded-md transition-colors duration-150",
        checked
          ? "bg-accent/[0.1] hover:bg-accent/[0.14]"
          : "hover:bg-foreground/[0.025]",
      )}
    >
      {onToggle && (
        // Igual Apostas: o checkbox só aparece no hover da linha ou com o modo
        // de seleção ativo — fixo em toda linha era ruído na fila.
        <div className={cn("flex w-10 shrink-0 justify-center transition-opacity", selectionMode || checked ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-within:opacity-100")}>
          <Checkbox checked={checked} onClick={(event) => onToggle(event.shiftKey)}
            onMouseDown={(event) => { if (event.shiftKey) event.preventDefault(); }}
            aria-label={`Selecionar ${tip.game ?? "tip"} (${tip.id})`}
            className="duration-150 group-hover:data-[state=unchecked]:border-foreground/45" />
        </div>
      )}
      <button
      type="button"
      onClick={(event) => {
        if (event.shiftKey && onToggle) onToggle(true);
        else if (selectionMode && onToggle) onToggle(false);
        else onSelect();
      }}
      onMouseDown={(event) => { if (event.shiftKey) event.preventDefault(); }}
      aria-current={selected}
      className={cn(
        tipGrid(showStatus, showStart),
        // O hover mora no container (linha inteira, checkbox incluso); aqui
        // só o foco de teclado, sem o contorno do clique.
        "min-w-0 flex-1 rounded-md px-3 py-2 text-left outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-foreground/25",
        // Linha aberta no painel: barra fina à esquerda, a mesma marcada ou não
        // — antes somava um fundo e um contorno por cima do da seleção.
        selected && "shadow-[inset_2px_0_0_0_var(--color-accent)]",
        selected && !checked && "bg-foreground/[0.04]",
      )}
    >
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium">
          {tip.game ?? "Jogo não identificado"}
        </span>
        {tip.market && (
          <span className="mt-0.5 block truncate text-xs opacity-50">{tip.market}</span>
        )}
        {missing.length > 0 && (
          <span className="mt-0.5 block truncate text-xs text-warning">Falta {missing.map((a) => a.name).join(", ")}</span>
        )}
      </span>

      {showStart && <TipStartCell eventStartAt={tip.eventStartAt} />}

      {/* Quebra em duas linhas em vez de cortar: "Esportes da Sorte" nao cabe
          numa linha sem uma coluna larga demais, e a linha ja tem duas alturas
          por causa do mercado. Ver a casa inteira importa mais que o alinhamento. */}
      <span className="line-clamp-2 text-sm leading-tight opacity-70">{tip.house ? houseDisplayName(tip.house) : "—"}</span>

      <span className="text-right text-sm font-medium tabular-nums">
        {tip.odd != null ? formatOdd(tip.odd, { decimals: 2 }) : "—"}
      </span>

      <span className="text-right text-sm tabular-nums opacity-70">
        {tip.recommendedStake !== null ? formatMoney(tip.recommendedStake) : "—"}
      </span>

      {showStatus && (
        <span>
          <Badge variant={status.variant}>{status.label}</Badge>
        </span>
      )}
    </button>
    </div>
  );
}
