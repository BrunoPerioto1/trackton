import { Check } from "@phosphor-icons/react";
import { CheckBox } from "@/components/ui/sheet-parts";
import { cn } from "@/lib/utils";

interface OptionRowProps {
  leading?: React.ReactNode;
  label: string;
  subtitle?: string;
  selected: boolean;
  onToggle: () => void;
  /** Contagem à direita, antes do marcador. */
  count?: number;
  /** Entre o rótulo e o marcador (a barrinha da fatia no Esporte). */
  trailing?: React.ReactNode;
  /** Escolha única (form de aposta): marcador redondo. Padrão: caixa quadrada. */
  single?: boolean;
  /** Sem apostas: texto apagado, mas ainda dá pra marcar. */
  dimmed?: boolean;
  /** @deprecated a caixa quadrada já é o padrão. */
  multi?: boolean;
  className?: string;
}

// Linha de opção das folhas: leading (barra de cor, logo, ícone), rótulo e
// subtítulo, e a caixa de marcar à direita. Selecionada só acende a caixa.
export function OptionRow({ leading, label, subtitle, selected, onToggle, count, trailing, single, dimmed, className }: OptionRowProps) {
  return (
    <button
      type="button"
      role={single ? "radio" : "checkbox"}
      aria-checked={selected}
      onClick={onToggle}
      className={cn("press flex w-full items-center gap-3.5 py-2.5 min-h-[56px] text-left", className)}
    >
      {leading}
      <span className={cn("flex-1 min-w-0", dimmed && "opacity-55")}>
        <span className="block text-base text-foreground truncate">{label}</span>
        {subtitle && <span className="block text-[13px] text-zinc-500 truncate">{subtitle}</span>}
      </span>
      {trailing}
      {count != null && <span className="shrink-0 text-sm tabular-nums text-zinc-500">{count}</span>}
      {single ? (
        <span
          aria-hidden="true"
          className={cn(
            "h-6 w-6 shrink-0 rounded-full border-2 flex items-center justify-center transition-colors",
            selected ? "bg-accent border-accent text-white" : "border-foreground/25",
          )}
        >
          {selected && <Check size={13} weight="bold" />}
        </span>
      ) : (
        <CheckBox checked={selected} />
      )}
    </button>
  );
}

/** Barra de cor do status, a mesma da lista. */
export function OptionBar({ color }: { color: string }) {
  return <span className="w-1 h-6 rounded-full shrink-0" style={{ background: color }} />;
}
