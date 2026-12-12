import { useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CheckCircle, XCircle, Clock, Trash, CircleNotch, DotsThree, HourglassMedium, type Icon } from "@phosphor-icons/react";
import { BottomSheet } from "./BottomSheet";
import { RowGroup } from "@/components/ui/sheet-parts";
import { ResultIdEnum } from "@/api/routes/get-bets";
import { cn } from "@/lib/utils";

interface BulkActionBarProps {
  count: number;
  loading: boolean;
  onSetStatus: (resultId: ResultIdEnum) => void;
  onDelete: () => void;
  onCancel: () => void;
}

type PendingAction = "won" | "lost" | "pending" | "delete" | "more" | null;

// "Mais": os resultados que aparecem pouco. Cashout fica de fora do lote:
// cada aposta precisa do valor que voltou, e isso é no detalhe, uma por uma.
const MORE: { resultId: ResultIdEnum; label: string }[] = [
  { resultId: ResultIdEnum.HALF_WON, label: "Meia ganha" },
  { resultId: ResultIdEnum.HALF_LOST, label: "Meia perdida" },
  { resultId: ResultIdEnum.CANCELED, label: "Cancelada" },
];

// Mobile: só o símbolo, ícone + cor bastam no espaço apertado. Desktop: barra
// numa linha só, com rótulo ao lado do ícone. `aria-label` nomeia o botão.
function BulkActionButton({
  icon: Icon,
  label,
  ariaLabel,
  onClick,
  disabled,
  pending,
  className,
}: {
  icon: Icon;
  label: string;
  ariaLabel: string;
  onClick: () => void;
  disabled?: boolean;
  pending?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cn(
        "h-[72px] rounded-2xl flex flex-col items-center justify-center gap-1 text-[15px] font-semibold transition-colors disabled:pointer-events-none",
        "md:h-9 md:flex-row md:gap-2 md:px-3 md:rounded-lg md:text-sm md:font-medium",
        disabled && !pending && "opacity-40",
        className
      )}
    >
      {pending ? <CircleNotch size={22} className="animate-spin" /> : <Icon size={22} />}
      <span>{label}</span>
    </button>
  );
}

export function BulkActionBar({ count, loading, onSetStatus, onDelete, onCancel }: BulkActionBarProps) {
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    if (!loading) setPendingAction(null);
  }, [loading]);

  if (count === 0) return null;

  const plural = count === 1 ? "" : "s";

  const handleStatus = (action: PendingAction, resultId: ResultIdEnum) => {
    setPendingAction(action);
    onSetStatus(resultId);
  };

  const handleConfirmDelete = () => {
    setConfirmOpen(false);
    setPendingAction("delete");
    onDelete();
  };

  return (
    <>
      <div
        role="toolbar"
        aria-label="Ações em lote"
        className={cn(
          "fixed z-50 p-4 space-y-3 rounded-3xl border border-foreground/10 bg-zinc-900/95 backdrop-blur-md",
          "animate-in slide-in-from-bottom-4 duration-200",
          "inset-x-3 bottom-[calc(12px+env(safe-area-inset-bottom))]",
          "md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:bottom-6",
          "md:flex md:items-center md:gap-3 md:space-y-0 md:p-2 md:pl-4 md:rounded-xl md:whitespace-nowrap"
        )}
        style={{ boxShadow: "var(--shadow-lg)" }}
      >
        {/* Celular: "MARCAR 2 COMO" e o Excluir em vermelho, separado e longe
            do polegar. Desktop: tudo numa linha, Limpar no fim. */}
        <div className="flex items-center justify-between gap-3 px-1 md:contents">
          <span aria-live="polite" className="text-xs font-semibold uppercase tracking-[0.08em] text-zinc-400 md:text-sm md:normal-case md:tracking-normal md:text-foreground">
            <span className="md:hidden">Marcar {count} como</span>
            <span className="hidden md:inline">{count} selecionada{plural}</span>
          </span>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            disabled={loading}
            className="flex h-9 items-center gap-1.5 text-base font-medium text-danger disabled:opacity-45 md:hidden"
          >
            {pendingAction === "delete" ? <CircleNotch size={18} className="animate-spin" /> : <Trash size={18} />} Excluir
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="hidden md:block shrink-0 md:order-last md:h-9 px-4 rounded-lg text-sm text-zinc-300 bg-foreground/[0.06] hover:bg-foreground/[0.1] disabled:opacity-45 disabled:pointer-events-none transition-colors"
          >
            Limpar
          </button>
        </div>

        <div className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2 md:flex">
          <BulkActionButton
            icon={CheckCircle}
            label="Ganhou"
            ariaLabel={`Marcar ${count} aposta${plural} como ganha`}
            onClick={() => handleStatus("won", ResultIdEnum.WON)}
            disabled={loading}
            pending={pendingAction === "won"}
            className="bg-success/[0.14] text-success hover:bg-success/20"
          />
          <BulkActionButton
            icon={XCircle}
            label="Perdeu"
            ariaLabel={`Marcar ${count} aposta${plural} como perdida`}
            onClick={() => handleStatus("lost", ResultIdEnum.LOST)}
            disabled={loading}
            pending={pendingAction === "lost"}
            className="bg-danger/[0.14] text-danger hover:bg-danger/20"
          />
          <BulkActionButton
            icon={HourglassMedium}
            label="Aberta"
            ariaLabel={`Marcar ${count} aposta${plural} como pendente`}
            onClick={() => handleStatus("pending", ResultIdEnum.PENDING)}
            disabled={loading}
            pending={pendingAction === "pending"}
            className="bg-foreground/[0.07] text-zinc-300 hover:bg-foreground/[0.1]"
          />
          <BulkActionButton
            icon={DotsThree}
            label="Mais"
            ariaLabel="Outros resultados"
            onClick={() => setMoreOpen(true)}
            disabled={loading}
            pending={pendingAction === "more"}
            className="w-[84px] bg-foreground/[0.07] text-zinc-300 hover:bg-foreground/[0.1] md:w-auto"
          />
          <BulkActionButton
            icon={Trash}
            label="Excluir"
            ariaLabel={`Excluir ${count} aposta${plural}`}
            onClick={() => setConfirmOpen(true)}
            disabled={loading}
            pending={pendingAction === "delete"}
            className="hidden md:flex bg-danger-solid text-white hover:bg-danger-solid/90"
          />
        </div>
      </div>

      <BottomSheet open={moreOpen} onOpenChange={setMoreOpen} title={`Marcar ${count} como`}>
        <RowGroup className="mb-4">
          {MORE.map((m) => (
            <button
              key={m.resultId}
              type="button"
              onClick={() => {
                setMoreOpen(false);
                handleStatus("more", m.resultId);
              }}
              className="press flex min-h-[60px] w-full items-center px-5 text-left text-[17px]"
            >
              {m.label}
            </button>
          ))}
        </RowGroup>
      </BottomSheet>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Excluir ${count} aposta${plural}?`}
        description="As apostas somem da lista e do histórico, e o lucro do período é recalculado sem elas. Não dá pra desfazer."
        confirmLabel={`Excluir ${count} aposta${plural}`}
        destructive
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
