import { Skeleton } from "@/components/ui/skeleton";
import { DashboardDesktopSkeleton } from "@/components/dashboard/DashboardDesktopSkeleton";
import { ApostasDesktopSkeleton } from "@/components/apostas/desktop/ApostasDesktopSkeleton";

import { TipsDesktopSkeleton } from "@/components/tips/desktop/TipsDesktopSkeleton";

import { ConferirDesktopSkeleton } from "@/components/conferir/desktop/ConferirDesktopSkeleton";

import { HousesDesktopSkeleton } from "@/components/house/desktop/HousesSkeleton";

import { AdminPageSkeleton } from "@/components/admin/desktop/AdminSkeleton";
import { ValorDesktopSkeleton } from "@/components/valor/desktop/ValorSkeleton";

import { SettingsPageSkeleton } from "@/components/perfil/desktop/SettingsSkeleton";

const PAGES: Record<string, () => JSX.Element> = {
  "/dashboard": DashboardDesktopSkeleton,
  "/bets": ApostasDesktopSkeleton,
  "/tips": TipsDesktopSkeleton,
  "/profile": () => <SettingsPageSkeleton tab="account" />,
  "/profile/preferences": () => <SettingsPageSkeleton tab="bank" />,
  "/profile/dashboard": () => <SettingsPageSkeleton tab="dashboard" />,
  "/plano": () => <SettingsPageSkeleton tab="plan" />,
  "/valor": ValorDesktopSkeleton,
  "/admin/pipeline": () => <AdminPageSkeleton tab="pipeline" />,
  "/admin/houses": () => <AdminPageSkeleton tab="houses" />,
  "/admin/users": () => <AdminPageSkeleton tab="users" />,
  "/admin/scanner": () => <AdminPageSkeleton tab="scanner" />,
  "/admin/tips": () => <AdminPageSkeleton tab="tips" />,
  "/houses": HousesDesktopSkeleton,
  "/settlement": ConferirDesktopSkeleton,
};

/** Desktop, enquanto o código da rota baixa: topo e corpo com a geometria da tela. */
export function RouteSkeleton({ path }: { path: string }) {
  const Body = PAGES[path];
  return (
    <div className="px-9 pb-9" role="status" aria-label="Carregando">
      <div className="flex items-center justify-between py-6">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-[34px] w-72 rounded-md" delay={60} />
      </div>
      {Body ? <Body /> : <Skeleton className="h-64 w-full rounded-xl" delay={120} />}
    </div>
  );
}
