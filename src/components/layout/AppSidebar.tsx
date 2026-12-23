import { Link, NavLink, useLocation } from "react-router-dom";
import {
  Bank,
  CaretRight,
  ClipboardText,
  GearSix,
  PaperPlaneTilt,
  Receipt,
  Scales,
  ShieldCheck,
  SidebarSimple,
  SignOut,
  SquaresFour,
  type Icon as PhosphorIcon,
} from "@phosphor-icons/react";
import { LogoIcon } from "@/components/brand/LogoIcon";
import { useMe } from "@/hooks/queries/use-me";
import { usePlan } from "@/hooks/queries/use-plan";
import { useSettlementQueue } from "@/hooks/apostas/use-settlement";
import { useTipCounts } from "@/hooks/queries/use-tips";
import { cn } from "@/lib/utils";
import { ResultIdEnum } from "@/api/routes/get-bets";
import { ADMIN_ROLE_ID } from "@/lib/admin-health";
import { displayName, initialsOf } from "@/lib/format";
import { useTheme } from "next-themes";
import { THEME_OPTIONS } from "@/components/perfil/ThemeSelect";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type BadgeKey = "overdue" | "suggestions" | "tips";

interface NavItem {
  label: string;
  icon: PhosphorIcon;
  href: string;
  /** Rotas que também acendem o item (abas da mesma área). */
  also?: string[];
  badge?: BadgeKey;
  // Número em azul em vez de apagado: pede ação do usuário.
  badgeHighlight?: boolean;
  // O número vira link próprio: leva direto ao que ele conta.
  badgeHref?: string;
  badgeLabel?: string;
  // Esconder aqui só evita oferecer tela que daria 403; quem protege de
  // verdade é o AdminGuard do backend.
  adminOnly?: boolean;
  caret?: boolean;
}

const MAIN: NavItem[] = [
  { label: "Dashboard", icon: SquaresFour, href: "/dashboard" },
  // A lista abre no mês atual e o badge conta pendentes de qualquer data:
  // sem o link próprio, clicar no número caía numa lista vazia.
  { label: "Apostas", icon: Receipt, href: "/bets", badge: "overdue", badgeHref: `/bets?status=${ResultIdEnum.PENDING}&period=tudo`, badgeLabel: "pendentes de jogo encerrado" },
  { label: "Tips", icon: PaperPlaneTilt, href: "/tips", badge: "tips" },
  { label: "Conferência", icon: ClipboardText, href: "/settlement", badge: "suggestions", badgeHighlight: true },
  { label: "Casas", icon: Bank, href: "/houses" },
  { label: "Valor", icon: Scales, href: "/valor", adminOnly: true },
];

const FOOTER: NavItem[] = [
  { label: "Administração", icon: ShieldCheck, href: "/admin/pipeline", also: ["/admin"], adminOnly: true, caret: true },
  { label: "Configurações", icon: GearSix, href: "/profile", also: ["/plano"] },
];

// Uma fonte só pra largura: o <main> do AppShell desloca pelo mesmo número.
export const SIDEBAR_WIDTH = 232;
export const SIDEBAR_COLLAPSED_WIDTH = 72;

type Me = ReturnType<typeof useMe>["me"];

function UserLines({ user, sub }: { user: Me; sub: string }) {
  return (
    <span className="min-w-0 flex-1 overflow-hidden">
      <span className="block truncate text-[13px] font-semibold leading-tight">{user ? displayName(user) : "…"}</span>
      <span className="block truncate text-xs leading-tight text-ink3">{sub}</span>
    </span>
  );
}

interface AppSidebarProps {
  collapsed?: boolean;
  setCollapsed?: (collapsed: boolean) => void;
}

export function AppSidebar({ collapsed = false, setCollapsed = () => {} }: AppSidebarProps) {
  const location = useLocation();
  const { me: user } = useMe();
  const { plan } = usePlan();
  const isAdmin = user?.roleId === ADMIN_ROLE_ID;
  // Proposta esperando confirmação é dinheiro parado: o número no menu é o que
  // faz o usuário voltar na conferência sem precisar lembrar dela sozinho.
  const { data: fila } = useSettlementQueue();
  const { data: tipCounts } = useTipCounts();

  const { theme, setTheme } = useTheme();
  // Sem escolha salva o app abre escuro (defaultTheme do App.tsx).
  const currentTheme = theme ?? "dark";
  const CurrentThemeIcon = (THEME_OPTIONS.find((o) => o.value === currentTheme) ?? THEME_OPTIONS[0]).icon;

  const planLabel = plan ? (plan.plan === "pro" ? "Plano Pro" : "Plano Grátis") : "";

  const renderItem = (item: NavItem) => {
    if (item.adminOnly && !isAdmin) return null;
    const Icon = item.icon;
    const isActive = [item.href, ...(item.also ?? [])].some((path) => location.pathname.startsWith(path));
    const badge = item.badge === "tips" ? tipCounts?.pending : item.badge ? fila?.[item.badge] : undefined;
    const badgeClass = cn("text-xs tabular-nums", item.badgeHighlight ? "font-semibold text-accent-text" : "text-ink3");
    return (
      <div key={item.href} className="relative">
        <NavLink
          to={item.href}
          title={collapsed ? item.label : undefined}
          aria-label={collapsed ? item.label : undefined}
          className={cn(
            "flex h-[34px] items-center gap-2.5 rounded-md text-sm transition-colors",
            collapsed ? "justify-center" : "px-2.5",
            isActive ? "bg-surface2 font-medium text-foreground" : "text-ink2 hover:bg-surface2/60 hover:text-foreground",
          )}
        >
          <span className="relative shrink-0">
            <Icon size={16} />
            {/* Recolhido não sobra largura pro número: vira só o ponto. */}
            {collapsed && !!badge && item.badgeHighlight && (
              <span className="absolute -right-1 -top-1 h-1.5 w-1.5 rounded-full bg-accent" />
            )}
          </span>
          {!collapsed && (
            <>
              <span className="truncate">{item.label}</span>
              {!!badge && !item.badgeHref && <span className={cn("ml-auto", badgeClass)}>{badge}</span>}
              {item.caret && <CaretRight size={12} className="ml-auto text-ink3" />}
            </>
          )}
        </NavLink>
        {/* Irmão do NavLink, não filho: link dentro de link não é HTML válido. */}
        {!collapsed && !!badge && item.badgeHref && (
          <Link
            to={item.badgeHref}
            aria-label={`${badge} ${item.badgeLabel}`}
            title={`Ver ${item.badgeLabel}`}
            className={cn("absolute right-1 top-1/2 -translate-y-1/2 rounded-md px-1.5 py-0.5 hover:bg-foreground/[0.1]", badgeClass)}
          >
            {badge}
          </Link>
        )}
      </div>
    );
  };

  return (
    <div
      className="group fixed left-0 top-0 z-50 flex h-dvh flex-col border-r border-line bg-background px-3 pb-3 pt-5 transition-[width] duration-200"
      style={{ width: collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH }}
    >
      <div className={cn("mb-6 flex h-7 items-center", collapsed ? "justify-center" : "gap-2.5 px-2.5")}>
        <LogoIcon className="h-7 w-7" />
        {!collapsed && <span className="truncate text-[15px] font-semibold">Trackton</span>}
        {/* O botão de recolher só aparece com o mouse no menu (ou pelo teclado). */}
        {!collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            className="ml-auto rounded text-ink3 opacity-0 transition-opacity hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100"
            aria-label="Recolher menu"
            title="Recolher menu"
          >
            <SidebarSimple size={16} />
          </button>
        )}
      </div>

      {collapsed && (
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="mb-3 self-center text-ink3 transition-colors hover:text-foreground"
          aria-label="Expandir menu"
          title="Expandir menu"
        >
          <SidebarSimple size={16} className="-scale-x-100" />
        </button>
      )}

      <nav className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">{MAIN.map(renderItem)}</nav>

      <div className="flex shrink-0 flex-col gap-0.5 pt-3">
        {FOOTER.map(renderItem)}
        {/* O bloco inteiro abre o menu da conta (tema e sair). */}
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Opções da conta"
            className={cn(
              "mt-2 flex w-full items-center gap-2.5 rounded-md py-1.5 text-left transition-colors hover:bg-surface2/60",
              collapsed ? "justify-center" : "px-2.5",
            )}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface2 text-[11px] font-semibold">
              {user ? initialsOf(displayName(user)) : "?"}
            </span>
            {!collapsed && <UserLines user={user} sub={planLabel} />}
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" sideOffset={6} className="w-56">
            <div className="px-2 py-1.5">
              <UserLines user={user} sub={user?.email ?? ""} />
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <CurrentThemeIcon size={16} className="mr-2" />
                Tema
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                {THEME_OPTIONS.map((o) => (
                  <DropdownMenuCheckboxItem key={o.value} checked={currentTheme === o.value} onCheckedChange={() => setTheme(o.value)}>
                    <o.icon size={16} className="mr-2" />
                    {o.label}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => { window.location.href = "/logout"; }}>
              <SignOut size={16} className="mr-2" />
              Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
