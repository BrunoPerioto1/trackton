import type { ReactNode } from "react";
import { ArrowClockwise, WifiSlash } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { DK_CARD, DK_SECONDARY } from "./styles";

/** Lista vazia, "tudo em dia" e afins: ícone, título, uma frase e a ação. */
export function DeskState({
  icon,
  title,
  description,
  action,
  bare = false,
  className,
}: {
  icon: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  /** Dentro de outro card: sem moldura própria. */
  bare?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex min-h-[256px] animate-fade-in flex-col items-center justify-center gap-2 px-6 py-8 text-center", !bare && DK_CARD, className)}>
      <span className="mb-1 text-ink3" aria-hidden="true">{icon}</span>
      <h3 className="text-[15px] font-semibold text-foreground">{title}</h3>
      {description && <p className="max-w-[300px] text-[13px] leading-relaxed text-ink2">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** "Não deu para carregar", sempre com o que continua a salvo. */
export function DeskError({
  onRetry,
  description = "Suas apostas continuam salvas.",
  bare,
  className,
}: {
  onRetry: () => void;
  description?: string;
  bare?: boolean;
  className?: string;
}) {
  return (
    <div role="alert">
      <DeskState
        bare={bare}
        className={className}
        icon={<WifiSlash size={22} />}
        title="Não deu para carregar"
        description={description}
        action={
          <button type="button" onClick={onRetry} className={DK_SECONDARY}>
            <ArrowClockwise size={14} /> Tentar de novo
          </button>
        }
      />
    </div>
  );
}
