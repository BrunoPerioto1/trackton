import type React from "react";
import { DK_CARD } from "@/components/desktop/styles";
import { cn } from "@/lib/utils";

export const FIELD = "h-10 w-full rounded-md border border-line bg-background px-3 text-[13px] text-foreground outline-none placeholder:text-ink3 focus:border-accent disabled:opacity-60";

/** Card de uma seção de Configurações: título, explicação e conteúdo. */
export function Card({ id, title, description, badge, children }: {
  id: string;
  title: string;
  description?: React.ReactNode;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={cn(DK_CARD, "p-6")}>
      <h2 id={id} className="flex scroll-mt-8 items-center gap-2 text-[15px] font-semibold">
        {title}
        {badge}
      </h2>
      {description && <p className="mt-1.5 text-[13px] text-ink2">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** Linha "texto à esquerda, ação à direita", separada por um fio. */
export function Row({ title, sub, children, className }: {
  title: React.ReactNode;
  sub?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-h-[58px] items-center gap-3 border-t border-line py-2.5 first:border-t-0", className)}>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-medium">{title}</p>
        {sub && <p className="mt-0.5 truncate text-[12px] text-ink3">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export function Switch({ on, label, disabled, onClick }: { on: boolean; label: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn("flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors disabled:opacity-60", on ? "justify-end bg-accent" : "justify-start bg-surface2")}
    >
      <span className="size-4 rounded-full bg-white shadow" />
    </button>
  );
}

/** Aparece só com alteração pendente: nada é salvo sem o clique. */
export function SaveBar({ saving, canSave, onSave, onDiscard }: { saving: boolean; canSave: boolean; onSave: () => void; onDiscard: () => void }) {
  return (
    <div role="region" aria-label="Alterações não salvas" className={cn(DK_CARD, "sticky bottom-4 z-20 flex animate-rise items-center gap-3 px-4 py-3")}>
      <span className="flex-1 text-[13px] text-ink2">Alterações não salvas</span>
      <button type="button" onClick={onDiscard} disabled={saving} className="h-[34px] px-3 text-[13px] text-ink2 hover:text-foreground">Descartar</button>
      <button type="button" onClick={onSave} disabled={!canSave} className="h-[34px] rounded-md bg-accent px-3.5 text-[13px] font-medium text-white disabled:opacity-50">
        {saving ? "Salvando…" : "Salvar alterações"}
      </button>
    </div>
  );
}
