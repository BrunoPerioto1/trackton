import type { ReactNode } from "react";
import { CalendarBlank, CaretRight, Check, Minus } from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { HouseAvatar } from "@/components/ui/house-avatar";
import { cn } from "@/lib/utils";

/**
 * Peças das folhas do celular (filtros, seleção, confirmações), no desenho do
 * "mobile enxuto": rótulo de seção em caixa alta, linhas de seleção agrupadas
 * num bloco só, botão principal alto no fim e "Limpar" azul no título.
 */

/** Seção da folha: rótulo pequeno em caixa alta em cima do conteúdo. */
export function SheetSection({ label, trailing, children, className }: { label: ReactNode; trailing?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("space-y-2.5", className)}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-medium uppercase tracking-[0.08em] text-zinc-500">{label}</h3>
        {trailing}
      </div>
      {children}
    </section>
  );
}

/** Bloco com divisórias, onde moram as linhas de seleção (Status, Casa, Esporte). */
export function RowGroup({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("overflow-hidden rounded-2xl bg-foreground/[0.045] divide-y divide-foreground/[0.06]", className)}>{children}</div>;
}

/**
 * Linha que abre outra folha: ícone, rótulo, o que está escolhido à direita e
 * a setinha. Sem escolha, o valor fica apagado ("Todos").
 */
export function SelectRow({
  icon: IconComponent,
  label,
  value,
  preview,
  active,
  onClick,
}: {
  icon?: Icon;
  label: string;
  value: ReactNode;
  /** Antes do valor: logos das casas, bolinhas de cor do status. */
  preview?: ReactNode;
  /** Algo escolhido: o valor acende. */
  active?: boolean;
  onClick: () => void;
}) {
  const handleClick = () => {
    // Teclado aberto + folha subindo brigam; fecha o teclado antes.
    const el = document.activeElement;
    if (el instanceof HTMLElement && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) el.blur();
    onClick();
  };
  return (
    <button type="button" onClick={handleClick} className="press flex min-h-[60px] w-full items-center gap-3 px-4 text-left hover:bg-foreground/[0.03]">
      {IconComponent && <IconComponent size={22} className="shrink-0 text-zinc-300" />}
      <span className="flex-1 text-base text-foreground">{label}</span>
      {preview}
      <span className={cn("min-w-0 truncate text-base", active ? "font-medium text-foreground" : "text-zinc-500")}>{value}</span>
      <CaretRight size={15} className="shrink-0 text-zinc-500" />
    </button>
  );
}

/** Logos das casas escolhidas, sobrepostos (no máximo 3). */
export function HouseStack({ names }: { names: string[] }) {
  if (!names.length) return null;
  return (
    <span className="flex shrink-0 -space-x-1.5">
      {names.slice(0, 3).map((name) => (
        <HouseAvatar key={name} name={name} size="sm" className="ring-2 ring-card" />
      ))}
    </span>
  );
}

/** "Limpar" azul no canto do título da folha. */
export function SheetClear({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="min-h-11 px-3 text-base font-medium text-accent-text disabled:text-zinc-600"
    >
      Limpar
    </button>
  );
}

/** Botão principal da folha: largura toda, alto, ao alcance do polegar. */
export function SheetButton({ className, ...props }: ButtonProps) {
  return <Button className={cn("h-14 w-full rounded-2xl text-base font-semibold [&_svg]:size-5", className)} {...props} />;
}

/** Caixa de marcar quadrada, a mesma da lista em modo seleção. */
export function CheckBox({ checked, partial, className }: { checked: boolean; partial?: boolean; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border-2 transition-colors",
        checked || partial ? "border-accent bg-accent text-white" : "border-foreground/25",
        className,
      )}
    >
      {/* O visto entra com o mesmo pop do ícone da aba ativa: marcar tem resposta, não só troca de cor. */}
      {partial ? <Minus size={14} weight="bold" /> : checked && <Check size={14} weight="bold" className="animate-pop-in" />}
    </span>
  );
}

/**
 * Caixa de marcar de uma linha de lista que entra e sai com o modo seleção.
 * Fica sempre montada e abre a largura aos poucos: sem isso a caixa aparecia de
 * uma vez e empurrava o texto de todas as linhas num salto. `gap` é o gap do
 * flex da linha (px), descontado enquanto a caixa está fechada.
 */
export function SelectSlot({ show, checked, gap = 14 }: { show: boolean; checked: boolean; gap?: number }) {
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center overflow-hidden"
      style={{
        width: show ? 24 : 0,
        marginRight: show ? 0 : -gap,
        opacity: show ? 1 : 0,
        transition:
          "width var(--dur-base) var(--ease-out-soft), margin-right var(--dur-base) var(--ease-out-soft), opacity var(--dur-fast) linear",
      }}
    >
      <CheckBox checked={show && checked} />
    </span>
  );
}

/** Chip de escolha das folhas: ativo claro (branco), inativo neutro. */
export function SheetChip({ active, onClick, children, className }: { active: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "press h-11 shrink-0 rounded-full px-4 text-base font-medium whitespace-nowrap transition-colors",
        active ? "bg-foreground text-background" : "bg-foreground/[0.06] text-zinc-300 hover:text-foreground",
        className,
      )}
    >
      {children}
    </button>
  );
}

/** Faixa de chips que rola de lado, sangrando até a borda da folha. */
export function SheetChipRow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", className)}>
      {children}
    </div>
  );
}

/** Campo do período personalizado: o intervalo em destaque e uma linha de ajuda. Abre o calendário. */
export function PeriodField({ label, hint, active, onClick }: { label: string; hint: string; active?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "press flex w-full items-center gap-3.5 rounded-2xl border bg-foreground/[0.045] px-4 py-3.5 text-left",
        active ? "border-accent/50" : "border-foreground/[0.06]",
      )}
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent-text">
        <CalendarBlank size={22} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-lg font-semibold text-foreground">{label}</span>
        <span className="block truncate text-sm text-zinc-500">{hint}</span>
      </span>
      <CaretRight size={15} className="shrink-0 text-zinc-500" />
    </button>
  );
}
