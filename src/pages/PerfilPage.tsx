import { Navigate, useLocation } from "react-router-dom";
import { MainLayout } from "@/components/layout/MainLayout";
import { useIsMobile } from "@/hooks/use-mobile";
import { useMe } from "@/hooks/queries/use-me";
import { useProfileSummary } from "@/hooks/perfil/use-profile-summary";
import { PerfilSkeleton } from "@/components/perfil/PerfilSkeleton";
import { PerfilMobileHeader, PerfilMobileView } from "@/components/perfil/PerfilMobileView";
import { AccountTab } from "@/components/perfil/desktop/AccountTab";
import { SettingsBodySkeleton } from "@/components/perfil/desktop/SettingsSkeleton";
import { SettingsLayout } from "@/components/perfil/SettingsLayout";

// Âncoras antigas que agora moram na aba "Banca e casas".
const BANK_ANCHORS = ["#bankroll-title", "#house-access-title", "#refused-houses-title"];

export default function PerfilPage() {
  const { hash } = useLocation();
  const isMobile = useIsMobile();
  const { me } = useMe();
  const metrics = useProfileSummary();

  if (!isMobile && BANK_ANCHORS.includes(hash)) return <Navigate to={`/profile/preferences${hash}`} replace />;

  if (!me) {
    return isMobile ? (
      <MainLayout title="Perfil" mobileHeader={<div className="skeleton h-7 w-32 rounded" />}>
        <PerfilSkeleton className="min-h-[calc(100dvh-190px)]" />
      </MainLayout>
    ) : (
      <SettingsLayout>
        <SettingsBodySkeleton tab="account" />
      </SettingsLayout>
    );
  }

  if (isMobile) {
    if (!metrics.isError && metrics.loading) {
      return (
        <MainLayout title="Perfil" mobileHeader={<div className="skeleton h-7 w-32 rounded" />}>
          <PerfilSkeleton className="min-h-[calc(100dvh-190px)]" />
        </MainLayout>
      );
    }
    return (
      <MainLayout
        title="Perfil"
        mobileHeader={<PerfilMobileHeader me={me} />}
      >
        <PerfilMobileView
          me={me}
          summary={metrics.summary}
          metricsLoading={metrics.loading}
          metricsError={metrics.isError}
          metricsUnavailable={metrics.unavailable}
        />
      </MainLayout>
    );
  }

  return (
    <SettingsLayout>
      <AccountTab me={me} totalBets={metrics.summary.totalBets} />
    </SettingsLayout>
  );
}
