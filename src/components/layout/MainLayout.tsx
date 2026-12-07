import { useLayoutEffect } from "react";
import { useShell } from "./AppShell";
import { cn } from "@/lib/utils";
import { AccessGlobe } from "./AccessGlobe";

interface MainLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  hideBottomNav?: boolean;
  titleWrapperClassName?: string;
  titleClassName?: string;
  subtitleClassName?: string;
  // Header mobile totalmente à parte (voltar/título/ícone), pra telas que não
  // cabem no padrão título+ações genérico em telas estreitas.
  mobileHeader?: React.ReactNode;
  // Mobile sem header e sem padding no corpo — a tela desenha de ponta a ponta
  // (Dashboard, onde o próprio conteúdo já é o "card" da tela toda).
  mobileFullBleed?: boolean;
  // Margem lateral de 32px no desktop (em vez de 24), no header e no corpo,
  // pra telas largas de cards (Dashboard).
  wideGutter?: boolean;
  // Desktop: contagem ao lado do título, na linha de base ("Apostas 2.280
  // registros"), como nos headers v2 do Claude Design.
  inlineSubtitle?: boolean;
  // Desktop: conteúdo próprio no lugar do título (Tips põe as abas aqui). O
  // globo continua no canto e a linha ganha a divisória de baixo das abas.
  desktopHeader?: React.ReactNode;
}

/**
 * Header + respiro do corpo de uma tela. A casca (sidebar/bottom nav) NAO mora
 * mais aqui: subiu pro <AppShell />, que fica acima do <Outlet /> e por isso
 * sobrevive as navegacoes.
 *
 * Nenhuma decisao de layout passa por JS aqui — as duas versoes do header sao
 * renderizadas e o `sm:` escolhe qual aparece.
 */
export function MainLayout({
  children,
  title,
  subtitle,
  actions,
  hideBottomNav = false,
  // Subtítulo embaixo do título, não ao lado: a contagem mora no subtítulo
  // (padrão do PageHeader no celular) e não disputa linha com o título.
  titleWrapperClassName,
  titleClassName = "text-2xl font-semibold tracking-tight",
  subtitleClassName,
  mobileHeader,
  mobileFullBleed = false,
  wideGutter = false,
  inlineSubtitle = false,
  desktopHeader,
}: MainLayoutProps) {
  const titleWrapperClass =
    titleWrapperClassName ?? (inlineSubtitle ? "flex items-baseline gap-3 min-w-0" : "flex flex-col gap-0.5 min-w-0");
  const subtitleClass =
    subtitleClassName ?? (inlineSubtitle ? "text-[13px] text-zinc-500 tabular-nums truncate" : "text-sm text-zinc-500 truncate");
  const { setBottomNavHidden } = useShell();

  // useLayoutEffect, nao useEffect: roda antes da pintura, entao a nav nunca
  // chega a aparecer num quadro nas telas que a escondem (perfil/conta) nem a
  // sumir com atraso ao entrar no modo de selecao.
  useLayoutEffect(() => {
    setBottomNavHidden(hideBottomNav);
    return () => setBottomNavHidden(false);
  }, [hideBottomNav, setBottomNavHidden]);

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 bg-background",
          mobileFullBleed && "hidden sm:block"
        )}
      >
        {mobileHeader && (
          <div className="sm:hidden flex items-center gap-3" style={{ padding: "12px 16px" }}>
            <div className="min-w-0 flex-1">{mobileHeader}</div>
            <AccessGlobe />
          </div>
        )}
        <div
          // Altura fixa: com e sem subtitulo o header ocupa o mesmo espaco.
          // Sem divisoria embaixo em nenhuma tela — o respiro separa.
          className={cn(
            "items-center justify-between gap-4 px-6",
            desktopHeader ? "border-b border-border pt-3" : "py-4 sm:min-h-[84px]",
            mobileHeader ? "hidden sm:flex" : "flex",
            wideGutter && "md:px-8",
          )}
        >
          {desktopHeader ? (
            <div className="min-w-0 flex-1 self-end">
              <h1 className="sr-only">{title}</h1>
              {desktopHeader}
            </div>
          ) : (
            <div className={titleWrapperClass}>
              <h1 className={titleClassName}>{title}</h1>
              {subtitle && <span className={subtitleClass}>{subtitle}</span>}
            </div>
          )}
          {/* Globo do verificador sempre por último, no canto direito. */}
          <div className={cn("flex items-center gap-2 shrink-0", desktopHeader && "pb-2")}>
            {actions}
            <AccessGlobe />
          </div>
        </div>
      </header>

      <div
        className={cn(
          "min-w-0",
          mobileFullBleed ? "pb-24 sm:p-4 sm:pb-24 md:p-6 md:pb-6" : "p-4 md:p-6 pb-24 md:pb-6",
          wideGutter && "md:px-8"
        )}
      >
        {children}
      </div>
    </>
  );
}
