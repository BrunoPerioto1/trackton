import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { MainLayout } from "@/components/layout/MainLayout";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/profile", label: "Conta" },
  { to: "/profile/preferences", label: "Banca e casas" },
  { to: "/profile/dashboard", label: "Dashboard" },
  { to: "/plano", label: "Plano" },
];

/** Casca das abas de Configurações no desktop. */
export function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <MainLayout title="Configurações">
      <div className="flex flex-col gap-5">
        <nav className="flex gap-6 border-b border-line" aria-label="Seções das configurações">
          {TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end
              className={({ isActive }) =>
                cn(
                  "-mb-px h-9 border-b-2 text-[14px] transition-colors",
                  isActive ? "border-accent-text font-medium text-foreground" : "border-transparent text-ink2 hover:text-foreground",
                )
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
        <div className="flex w-full max-w-[920px] flex-col gap-5 pb-4">{children}</div>
      </div>
    </MainLayout>
  );
}
