import { useState } from "react";
import { CheckCircle, CircleNotch, DotsThree, HourglassMedium, Trash, XCircle, type Icon } from "@phosphor-icons/react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ResultIdEnum } from "@/api/routes/get-bets";
import { cn } from "@/lib/utils";

const BUTTON = "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-[13px] font-medium disabled:pointer-events-none disabled:opacity-45";

function Action({ icon: IconComponent, label, onClick, disabled, className }: { icon: Icon; label: string; onClick: () => void; disabled: boolean; className: string }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={cn(BUTTON, className)}>
      <IconComponent size={15} /> {label}
    </button>
  );
}

/** Barra flutuante no pé do card da lista. Cashout fica fora: cada um tem seu valor. */
export function BulkBar({
  count,
  loading,
  onSetStatus,
  onDelete,
  onClear,
}: {
  count: number;
  loading: boolean;
  onSetStatus: (resultId: ResultIdEnum) => void;
  onDelete: () => void;
  onClear: () => void;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  if (count === 0) return null;
  const plural = count === 1 ? "" : "s";

  return (
    <div className="sticky bottom-4 z-10 px-5 pb-1 pt-3">
      <div role="toolbar" aria-label="Ações em lote" className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface2 p-2 pl-4 shadow-lg">
        <span aria-live="polite" className="mr-auto flex items-center gap-2 text-[13px] font-medium tabular-nums">
          {loading && <CircleNotch size={14} className="animate-spin" />}
          {count} selecionada{plural}
        </span>
        <Action icon={CheckCircle} label="Ganhou" disabled={loading} onClick={() => onSetStatus(ResultIdEnum.WON)} className="bg-success/[0.14] text-success hover:bg-success/20" />
        <Action icon={XCircle} label="Perdeu" disabled={loading} onClick={() => onSetStatus(ResultIdEnum.LOST)} className="bg-danger/[0.14] text-danger hover:bg-danger/20" />
        <Action icon={HourglassMedium} label="Aberta" disabled={loading} onClick={() => onSetStatus(ResultIdEnum.PENDING)} className="hover:bg-foreground/[0.07]" />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" disabled={loading} className={cn(BUTTON, "hover:bg-foreground/[0.07]")}>
              <DotsThree size={15} weight="bold" /> Mais
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="top">
            <DropdownMenuItem onClick={() => onSetStatus(ResultIdEnum.HALF_WON)}>Meia ganha</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onSetStatus(ResultIdEnum.HALF_LOST)}>Meia perdida</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onSetStatus(ResultIdEnum.CANCELED)}>Cancelada</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Action icon={Trash} label="Excluir" disabled={loading} onClick={() => setConfirmOpen(true)} className="bg-danger-solid text-white hover:bg-danger-solid/90" />
        <button type="button" onClick={onClear} disabled={loading} className={cn(BUTTON, "text-ink2 hover:bg-foreground/[0.07]")}>Limpar</button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Excluir ${count} aposta${plural}?`}
        description={`${count === 1 ? "Ela some" : "Elas somem"} da lista e do histórico, e o lucro do período é recalculado sem ${count === 1 ? "ela" : "elas"}. Não dá para desfazer.`}
        confirmLabel={`Excluir ${count}`}
        destructive
        onConfirm={() => {
          setConfirmOpen(false);
          onDelete();
        }}
      />
    </div>
  );
}
