import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { CaretLeft, X } from "@phosphor-icons/react";
import { useNavigate } from "react-router-dom";
import { AccessGlobe } from "./AccessGlobe";
import { SearchField } from "@/components/ui/search-field";
import { CheckBox } from "@/components/ui/sheet-parts";
import { cn } from "@/lib/utils";

/**
 * Topos das telas do celular no "mobile enxuto". Ficam dentro do corpo (a tela
 * usa `mobileFullBleed` no MainLayout) e grudam no topo ao rolar.
 */

const sticky = "sticky top-0 z-30 bg-background";

/** Tela raiz (aba): título grande, subtítulo com a contagem, ícones e o globo. */
export function MobileTopBar({
  title,
  subtitle,
  actions,
  children,
  className,
}: {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  /** Embaixo do título, ainda dentro do topo fixo (as abas). */
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn(sticky, "sm:hidden", className)}>
      <div className="flex items-start gap-1 px-5 pt-6 pb-2">
        <div className="min-w-0 flex-1">
          <h1 className="text-[32px] font-bold leading-tight tracking-tight">{title}</h1>
          {subtitle && <p className="mt-0.5 truncate text-[15px] text-zinc-400">{subtitle}</p>}
        </div>
        {actions}
        <AccessGlobe />
      </div>
      {children}
    </header>
  );
}

/** Tela empilhada: voltar, título menor com subtítulo e uma ação à direita. */
export function MobileStackBar({
  title,
  subtitle,
  back,
  action,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Rota fixa, callback, ou omitido pra voltar no histórico. */
  back?: string | (() => void);
  action?: ReactNode;
  className?: string;
}) {
  const navigate = useNavigate();
  const goBack = () => (typeof back === "function" ? back() : back ? navigate(back) : navigate(-1));
  return (
    <header className={cn(sticky, "flex items-center gap-1 px-2 pt-4 pb-3 sm:hidden", className)}>
      <button type="button" onClick={goBack} aria-label="Voltar" className="flex h-11 w-11 shrink-0 items-center justify-center text-zinc-200">
        <CaretLeft size={22} />
      </button>
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[22px] font-semibold leading-tight tracking-tight">{title}</h1>
        {subtitle && <p className="truncate text-sm text-zinc-400">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

/**
 * Modo seleção: fechar, a contagem e uma caixa pra marcar todas, no mesmo
 * estilo das caixas da lista. Fica FIXA por cima do topo da tela, que continua
 * no lugar por baixo: trocar o topo no fluxo mudava a altura acima da lista e
 * a aposta segurada pulava ~140px. 94px = bloco do título do MobileTopBar.
 */
export function SelectionTopBar({
  count,
  noun,
  total,
  onClose,
  onToggleAll,
  className,
}: {
  count: number;
  /** ["selecionada", "selecionadas"]. */
  noun?: [string, string];
  total: number;
  onClose: () => void;
  onToggleAll: () => void;
  className?: string;
}) {
  const [one, many] = noun ?? ["selecionada", "selecionadas"];
  const all = total > 0 && count === total;
  return (
    <header className={cn("fixed inset-x-0 top-0 z-40 flex h-[94px] items-center gap-2 bg-background px-3 pt-3 animate-fade-in sm:hidden", className)}>
      <button type="button" onClick={onClose} aria-label="Sair da seleção" className="flex h-11 w-11 shrink-0 items-center justify-center text-zinc-200">
        <X size={24} />
      </button>
      <h1 className="min-w-0 flex-1 truncate text-[26px] font-bold tracking-tight tabular-nums" aria-live="polite">
        {count} {count === 1 ? one : many}
      </h1>
      <button type="button" onClick={onToggleAll} aria-label={all ? "Desmarcar todas" : "Marcar todas"} className="flex h-11 w-11 items-center justify-center">
        <CheckBox checked={all} partial={!all && count > 0} className="h-7 w-7 rounded-lg" />
      </button>
    </header>
  );
}

/** Busca no lugar do título e das abas, com Cancelar pra voltar. */
export function SearchTopBar({
  value,
  onChange,
  onCancel,
  inputRef,
  placeholder,
  children,
}: {
  value: string;
  onChange: (value: string) => void;
  onCancel: () => void;
  inputRef?: RefObject<HTMLInputElement>;
  placeholder: string;
  /** Embaixo do campo: os chips com o que achou em cada aba. */
  children?: ReactNode;
}) {
  return (
    <header className={cn(sticky, "px-5 pt-5 pb-3 sm:hidden")}>
      <div className="flex items-center gap-3">
        <SearchField ref={inputRef} value={value} onChange={onChange} placeholder={placeholder} className="flex-1 border-accent/60" />
        <button type="button" onClick={onCancel} className="shrink-0 text-base font-medium text-accent-text">
          Cancelar
        </button>
      </div>
      {children && <div className="mt-3">{children}</div>}
    </header>
  );
}

/** Abas sublinhadas embaixo do título, com um ícone de ajuste no fim. */
export function UnderlineTabs<T extends string>({
  tabs,
  value,
  onChange,
  trailing,
}: {
  tabs: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  trailing?: ReactNode;
}) {
  // Sublinhado único que desliza até a aba ativa (antes cada aba ligava a
  // própria borda e a troca era um pulo).
  const listRef = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState<{ left: number; width: number } | null>(null);
  useLayoutEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (el) setBar({ left: el.offsetLeft, width: el.offsetWidth });
  }, [value, tabs]);

  return (
    <div className="flex items-end gap-2 border-b border-foreground/[0.08] pl-5 pr-3">
      <div ref={listRef} role="tablist" className="relative flex min-w-0 flex-1 items-end gap-4 overflow-x-auto [scrollbar-width:none] min-[390px]:gap-6">
        {tabs.map((t) => {
          const active = t.value === value;
          return (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(t.value)}
              className={cn(
                "shrink-0 whitespace-nowrap pb-3 pt-2 text-base transition-colors duration-200 min-[390px]:text-[17px]",
                active ? "font-semibold text-foreground" : "text-zinc-500",
              )}
            >
              {t.label}
            </button>
          );
        })}
        {bar && (
          <span
            aria-hidden="true"
            className="absolute bottom-0 left-0 h-0.5 rounded-full bg-foreground"
            style={{
              width: bar.width,
              transform: `translate3d(${bar.left}px, 0, 0)`,
              transition: "transform var(--dur-base) var(--ease-out-soft), width var(--dur-base) var(--ease-out-soft)",
            }}
          />
        )}
      </div>
      {trailing && <div className="shrink-0 pb-1">{trailing}</div>}
    </div>
  );
}

/** Contagem dentro de um chip de aba da busca ("Pendentes 1"). */
export function CountChip({ active, label, count, onClick }: { active: boolean; label: string; count?: number; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "press h-11 shrink-0 rounded-full px-4 text-base font-medium tabular-nums whitespace-nowrap",
        active ? "bg-foreground text-background" : "bg-foreground/[0.07] text-zinc-300",
      )}
    >
      {label}
      {count !== undefined && ` ${count}`}
    </button>
  );
}
