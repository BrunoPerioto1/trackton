import type { ReactNode } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/** Janela do desktop novo: raio 14, título 16, rodapé separado por linha. */
export function DeskModal({
  open,
  onClose,
  title,
  subtitle,
  className,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent
        aria-describedby={undefined}
        // O foco fica na janela (Ctrl+V já funciona) em vez de realçar o primeiro
        // campo; quem pede autoFocus continua recebendo.
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          const content = e.currentTarget as HTMLElement;
          if (!content.contains(document.activeElement)) content.focus();
        }}
        className={cn("flex max-w-[456px] flex-col gap-0 border-line bg-surface p-0 sm:rounded-[14px]", className)}
      >
        <div className="px-5 pb-1 pr-12 pt-5">
          <DialogTitle className="text-[16px] font-semibold leading-tight">{title}</DialogTitle>
          {subtitle && <p className="mt-1 truncate text-[12px] text-ink3">{subtitle}</p>}
        </div>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function DeskModalBody({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("flex flex-col gap-3.5 px-5 py-4", className)}>{children}</div>;
}

export function DeskModalFooter({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-4">{children}</div>;
}
