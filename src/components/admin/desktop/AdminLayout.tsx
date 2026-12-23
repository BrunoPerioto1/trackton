import type { ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { MainLayout } from "@/components/layout/MainLayout";
import { DK_CARD } from "@/components/desktop/styles";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/admin/pipeline", label: "Pipeline", also: "/admin/tips" },
  { to: "/admin/houses", label: "Casas" },
  { to: "/admin/users", label: "Usuários" },
  { to: "/admin/scanner", label: "Scanner" },
];

/** Casca das abas de Administração no desktop. */
export function AdminLayout({ actions, children }: { actions?: ReactNode; children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <MainLayout title="Administração" actions={actions}>
      <div className="flex flex-col gap-5">
        <nav className="flex gap-6 border-b border-line" aria-label="Seções da administração">
          {TABS.map((tab) => {
            const active = pathname === tab.to || pathname === tab.also;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                className={cn("-mb-px h-9 border-b-2 text-[14px] transition-colors", active ? "border-accent-text font-medium text-foreground" : "border-transparent text-ink2 hover:text-foreground")}
              >
                {tab.label}
              </NavLink>
            );
          })}
        </nav>
        {children}
      </div>
    </MainLayout>
  );
}

/** Os recortes dentro do card, em pílulas, com a contagem. */
export function Chips<T extends string | number | null>({ options, value, onChange, label, trailing }: {
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  trailing?: ReactNode;
}) {
  return (
    <div className="flex min-h-[52px] flex-wrap items-center gap-1 border-b border-line px-6 py-2">
      <div role="tablist" aria-label={label} className="flex min-w-0 flex-1 flex-wrap gap-1">
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            role="tab"
            aria-selected={value === o.value}
            onClick={() => onChange(o.value)}
            className={cn("flex h-[30px] items-center gap-1.5 rounded-md px-2.5 text-[13px]", value === o.value ? "bg-surface2 font-medium" : "text-ink2 hover:bg-surface2/60")}
          >
            {o.label}
            {o.count !== undefined && <span className="text-[12px] tabular-nums text-ink3">{o.count}</span>}
          </button>
        ))}
      </div>
      {trailing}
    </div>
  );
}

export function Badge({ tone = "neutral", children }: { tone?: "neutral" | "accent" | "warn"; children: ReactNode }) {
  return (
    <span className={cn("inline-flex h-[19px] shrink-0 items-center rounded-md px-1.5 text-[11px] font-medium", tone === "accent" ? "bg-soft text-accent-text" : tone === "warn" ? "bg-warn-soft text-warning" : "bg-surface2 text-ink2")}>
      {children}
    </span>
  );
}

export function AdminCard({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <section aria-label={label} className={cn(DK_CARD, "min-w-0 overflow-hidden", className)}>
      {children}
    </section>
  );
}
