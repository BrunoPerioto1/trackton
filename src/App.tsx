import { lazy, Suspense, useEffect } from "react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { MobileToaster } from "@/lib/action-toast";
import { ThemeProvider } from "next-themes";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppShell } from "./components/layout/AppShell";
import NotFound from "./pages/NotFound";
// Lazy: o topo do login usa o <Logo /> da landing, que traz a fonte do wordmark.
// Importado direto, a fonte entraria no CSS do app inteiro.
const AuthPage = lazy(() => import("./pages/AuthPage"));
const DashboardPage = lazy(() => import("./pages/DashboardPage").then((m) => ({ default: m.DashboardPage })));
const ApostasPage = lazy(() => import("./pages/ApostasPage"));
const CasasPage = lazy(() => import("./pages/CasasPage").then((m) => ({ default: m.CasasPage })));
const ConferirPage = lazy(() => import("./pages/ConferirPage"));
const TipsPage = lazy(() => import("./pages/TipsPage"));
const PerfilPage = lazy(() => import("./pages/PerfilPage"));
const AccountPage = lazy(() => import("./pages/perfil/AccountPage"));
const PasswordPage = lazy(() => import("./pages/perfil/PasswordPage"));
const TelegramPage = lazy(() => import("./pages/perfil/TelegramPage"));
const PreferencesPage = lazy(() => import("./pages/perfil/PreferencesPage"));
const DashboardPreferencesPage = lazy(() => import("./pages/perfil/DashboardPreferencesPage"));
const AdminPage = lazy(() => import("./pages/AdminPage"));
const AdminTipsPage = lazy(() => import("./pages/AdminTipsPage"));
const AdminHousesPage = lazy(() => import("./pages/AdminHousesPage"));
const AdminUsersPage = lazy(() => import("./pages/AdminUsersPage"));
const AdminScannerPage = lazy(() => import("./pages/AdminScannerPage"));
const ValorPage = lazy(() => import("./pages/ValorPage"));
const PlanoPage = lazy(() => import("./pages/PlanoPage"));
const LandingPage = lazy(() => import("./pages/LandingPage"));
// Lazy como a landing: as duas trazem o <Logo />, e com ele a fonte dos títulos.
const LegalPage = lazy(() => import("./pages/LegalPage"));
// Mini App do ✏️ Editar da tip (abre dentro do Telegram, sem login do site).
const TgEditarPage = lazy(() => import("./pages/TgEditarPage"));
import { Navigate, useLocation, useSearchParams } from "react-router-dom";
import { RouteSkeleton } from "@/components/desktop/RouteSkeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { clearToken, getToken } from '@/lib/auth-session';
import { useMe } from '@/hooks/queries/use-me';
import { usePlan } from '@/hooks/queries/use-plan';
import type { ProFeature } from '@/api/routes/get-me';
import { MainLayout } from '@/components/layout/MainLayout';
import { PageHeader } from '@/components/ui/page-header';
import { ConferenciaUpsell } from '@/components/conferir/ConferenciaUpsell';
import { ADMIN_ROLE_ID } from '@/lib/admin-health';
import { useIsMobile } from '@/hooks/use-mobile';
import type { LegalDoc } from './pages/LegalPage';

// staleTime alto de proposito: os dados do dashboard sao por usuario e mudam
// so quando ele registra/edita uma aposta. Sem isso o padrao do react-query e
// staleTime 0, que refaz a requisicao a cada montagem e a cada foco de aba.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

// Os filtros de /bets só leem a URL ao montar; o badge da sidebar leva a
// ?status=9&period=tudo estando já na tela, então a chave remonta. Só esses
// dois: ?compartilhado some da URL depois de lido e não pode remontar.
function BetsRoute() {
  const [params] = useSearchParams();
  return <ApostasPage key={`${params.get("status")}|${params.get("period")}`} />;
}

const App = () => (
  // Escuro e o padrao: quem nunca escolheu continua vendo o app como sempre.
  // attribute="class" poe `dark`/`light` no <html>, que e o que o index.css le.
  <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
  <QueryClientProvider client={queryClient}>
    <Sonner />
    <MobileToaster />
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingRoute />} />
        <Route
          path="/login"
          element={
            <Suspense fallback={<div className="min-h-dvh bg-background" />}>
              <AuthPage key="login" />
            </Suspense>
          }
        />
        {/* Link do "Esqueci a senha" (e-mail e bot). Key própria: sair daqui
            pro /login remonta a tela, em vez de herdar a etapa de senha nova. */}
        <Route
          path="/redefinir-senha"
          element={
            <Suspense fallback={<div className="min-h-dvh bg-background" />}>
              <AuthPage key="reset" />
            </Suspense>
          }
        />
        <Route path="/termos" element={<LegalRoute doc="termos" />} />
        <Route path="/privacidade" element={<LegalRoute doc="privacidade" />} />
        <Route
          path="/tg/editar"
          element={
            <Suspense fallback={<div className="min-h-dvh bg-background" />}>
              <TgEditarPage />
            </Suspense>
          }
        />
        {/* Layout route sem path: a casca (sidebar/bottom nav) monta uma vez
            e as telas trocam dentro do <Outlet />. Antes cada pagina montava a
            propria casca, entao ela remontava a cada navegacao. */}
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<RequireAuth><DashboardPage /></RequireAuth>} />
          <Route path="/profile" element={<RequireAuth><PerfilPage /></RequireAuth>} />
          <Route path="/profile/account" element={<RequireAuth><AccountPage /></RequireAuth>} />
          <Route path="/profile/password" element={<RequireAuth><PasswordPage /></RequireAuth>} />
          {/* Telas de celular. No desktop tudo mora em /profile, então o link
              (checklist do dashboard, bot) cai direto na seção certa. */}
          <Route path="/profile/telegram" element={<RequireAuth><MobileOnly desktop="/profile#integrations-title"><TelegramPage /></MobileOnly></RequireAuth>} />
          <Route path="/profile/preferences" element={<RequireAuth><MobileOnly desktop="/profile#bankroll-title"><PreferencesPage /></MobileOnly></RequireAuth>} />
          <Route path="/profile/dashboard" element={<RequireAuth><DashboardPreferencesPage /></RequireAuth>} />
          <Route path="/bets" element={<RequireAuth><BetsRoute /></RequireAuth>} />
          <Route path="/settlement" element={<RequireAuth><RequirePro feature="settlement" title="Conferência"><ConferirPage /></RequirePro></RequireAuth>} />
          {/* "Liquidar na mão" virou aba da Conferência. */}
          <Route path="/settlement/review" element={<Navigate to="/settlement?aba=mao" replace />} />
          <Route path="/houses" element={<RequireAuth><CasasPage /></RequireAuth>} />
          <Route path="/tips" element={<RequireAuth><TipsPage /></RequireAuth>} />
          {/* Só admin: a cota de consultas das odds é uma só pro sistema inteiro. */}
          <Route path="/valor" element={<RequireAdmin><ValorPage /></RequireAdmin>} />
          <Route path="/plano" element={<RequireAuth><PlanoPage /></RequireAuth>} />
          <Route path="/admin" element={<Navigate to="/admin/pipeline" replace />} />
          <Route path="/admin/pipeline" element={<RequireAdmin><AdminPage /></RequireAdmin>} />
          <Route path="/admin/houses" element={<RequireAdmin><AdminHousesPage /></RequireAdmin>} />
          <Route path="/admin/users" element={<RequireAdmin><AdminUsersPage /></RequireAdmin>} />
          <Route path="/admin/tips" element={<RequireAdmin><AdminTipsPage /></RequireAdmin>} />
          <Route path="/admin/scanner" element={<RequireAdmin><AdminScannerPage /></RequireAdmin>} />
        </Route>
        {}
        <Route path="/logout" element={<LogoutRoute />} />
        {/* Link antigo (PIX manual, mensagens velhas do bot): a renovação virou a página Plano. */}
        <Route path="/renovar" element={<Navigate to="/plano" replace />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  </QueryClientProvider>
  </ThemeProvider>
);

export default App;

/** Troca de rota: barras no lugar do conteúdo, não um "Carregando…" solto. */
function RouteFallback() {
  const isMobile = useIsMobile();
  const { pathname } = useLocation();
  if (!isMobile) return <RouteSkeleton path={pathname} />;
  return (
    // Segue o topo das telas do celular (título grande em px-5 pt-6).
    <div className="space-y-4 px-5 pt-6" role="status" aria-label="Carregando">
      <Skeleton className="h-9 w-32" />
      <Skeleton className="h-4 w-48" delay={60} />
      <Skeleton className="h-48 w-full rounded-2xl" delay={120} />
    </div>
  );
}

/** A landing é pra quem chega de fora: logado, `/` vai direto pro dashboard. */
function LandingRoute() {
  if (getToken()) return <Navigate to="/dashboard" replace />;
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <LandingPage />
    </Suspense>
  );
}

/** Termos e privacidade: abertas pra todo mundo, logado ou não. */
function LegalRoute({ doc }: { doc: LegalDoc }) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <LegalPage doc={doc} />
    </Suspense>
  );
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const token = typeof window !== 'undefined' ? getToken() : null;
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return <Suspense fallback={<RouteFallback />}>{children}</Suspense>;
}

/**
 * Rota de admin. O papel vem do /users/me, entao enquanto o me nao carregou a
 * tela mostra o fallback — redirecionar nesse intervalo jogaria o proprio admin
 * pro dashboard toda vez que ele abrisse /admin direto pela URL.
 *
 * Isto e' so' a casca: quem barra de verdade e' o AdminGuard do backend, que
 * responde 403 pras rotas /admin independentemente do que a tela faca.
 */
function RequireAdmin({ children }: { children: React.ReactNode }) {
  const token = typeof window !== 'undefined' ? getToken() : null;
  const { me } = useMe();

  if (!token) return <Navigate to="/login" replace />;
  if (!me) return <RouteFallback />;
  if (me.roleId !== ADMIN_ROLE_ID) return <Navigate to="/dashboard" replace />;

  return <Suspense fallback={<RouteFallback />}>{children}</Suspense>;
}

/**
 * Tela do Pro. No Grátis mostra o convite no lugar da tela, que nem chega a
 * montar: as consultas dela dariam 403. Quem barra de verdade é o ProGuard do
 * backend.
 */
function RequirePro({ feature, title, children }: { feature: ProFeature; title: string; children: React.ReactNode }) {
  const { loaded, can } = usePlan();
  if (!loaded) return <RouteFallback />;
  if (!can(feature)) {
    return (
      <MainLayout title={title} mobileHeader={<PageHeader title={title} />}>
        <ConferenciaUpsell />
      </MainLayout>
    );
  }
  return <>{children}</>;
}

/** Tela só de celular: no desktop vai pra seção equivalente de Configurações. */
function MobileOnly({ desktop, children }: { desktop: string; children: React.ReactNode }) {
  const isMobile = useIsMobile();
  if (!isMobile) return <Navigate to={desktop} replace />;
  return <>{children}</>;
}

function LogoutRoute() {
  useEffect(() => {
    queryClient.clear();
    clearToken();
  }, []);
  return <Navigate to="/login" replace />;
}
