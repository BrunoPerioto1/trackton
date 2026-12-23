import type { ReactNode } from "react";
import { formatInt } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Abas dentro do card: 50px, sublinhado de 2px em accent-text. */
export function DeskTabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
  trailing,
}: {
  tabs: { value: T; label: string; count?: number }[];
  value: T | null;
  onChange: (value: T) => void;
  label: string;
  /** Canto direito da faixa (resumo, atalho). */
  trailing?: ReactNode;
}) {
  return (
    <div className="flex h-[50px] items-stretch gap-6 border-b border-line px-6">
      <div role="tablist" aria-label={label} className="flex gap-6">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={value === tab.value}
            onClick={() => onChange(tab.value)}
            className={cn(
              "-mb-px flex items-center gap-1.5 whitespace-nowrap border-b-2 text-[14px]",
              value === tab.value ? "border-accent-text font-semibold text-foreground" : "border-transparent text-ink2 hover:text-foreground",
            )}
          >
            {tab.label}
            {tab.count != null && <span className="text-[12px] font-normal tabular-nums text-ink3">{formatInt(tab.count)}</span>}
          </button>
        ))}
      </div>
      {trailing && <div className="ml-auto flex min-w-0 items-center">{trailing}</div>}
    </div>
  );
}
