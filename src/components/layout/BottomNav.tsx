import { NavLink, useLocation } from "react-router-dom";
import { CircleUser, ClipboardCheck, Landmark, LayoutGrid, ReceiptText, Send } from "lucide-react";
import { useSettlementQueue } from "@/hooks/apostas/use-settlement";
import { useTipCounts } from "@/hooks/queries/use-tips";
import { tapHaptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";

// Barra de baixo do celular, no desenho aprovado do trackton.pen ("Aviso e menu
// de baixo"): seis abas, pílula azul atrás do ícone ativo, rótulo de 11px.
const items = [
  { label: "Início", icon: LayoutGrid, path: "/dashboard" },
  { label: "Apostas", icon: ReceiptText, path: "/bets" },
  { label: "Tips", icon: Send, path: "/tips" },
  // "Conferência" não cabe numa aba de 62px (telas de 375px): lá vira "Conferir".
  { label: "Conferência", short: "Conferir", icon: ClipboardCheck, path: "/settlement" },
  { label: "Casas", icon: Landmark, path: "/houses" },
  { label: "Perfil", icon: CircleUser, path: "/profile" },
];

const badge = "absolute left-[30px] -top-[3px] min-w-[18px] rounded-lg px-[5px] text-center text-[10px] font-bold leading-4 tabular-nums";

export function BottomNav() {
  const location = useLocation();
  const { data: fila } = useSettlementQueue();
  const { data: tipCounts } = useTipCounts();
  const activeIndex = items.findIndex((item) => location.pathname.startsWith(item.path));

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 flex border-t border-foreground/[0.07] bg-background pt-2 sm:hidden"
      style={{ paddingBottom: "max(8px, env(safe-area-inset-bottom))" }}
    >
      {/* Pílula atrás do ícone ativo: desliza entre as abas em vez de sumir e
          reaparecer. Mesmo tamanho do .pen (48×28). */}
      {activeIndex >= 0 && (
        <span
          aria-hidden
          className="pointer-events-none absolute top-2 flex justify-center"
          style={{
            width: `${100 / items.length}%`,
            transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
            transition: "transform var(--dur-base) var(--ease-out-soft)",
          }}
        >
          <span className="h-7 w-12 rounded-full bg-accent/[0.18]" />
        </span>
      )}

      {items.map((item, index) => {
        const Icon = item.icon;
        const isActive = index === activeIndex;
        const count =
          item.path === "/settlement" ? fila?.suggestions : item.path === "/tips" && !isActive ? tipCounts?.pending : undefined;
        return (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={() => !isActive && tapHaptic()}
            className="press flex min-w-0 flex-1 flex-col items-center gap-1"
            style={{
              color: isActive ? "var(--color-nav-active)" : "#71717a",
              // O style inline vence o `.press`: sem o transform aqui, o encolher
              // do toque perdia a transição e "pulava".
              transition: "color var(--dur-base) var(--ease-out-soft), transform var(--dur-fast) var(--ease-out-soft)",
            }}
          >
            <span className="relative flex h-7 w-12 items-center justify-center">
              {/* key remonta o ícone ao ativar, o que redispara o pop. */}
              <Icon key={isActive ? "on" : "off"} size={20} strokeWidth={isActive ? 2.1 : 1.8} className={cn(isActive && "animate-pop-in")} />
              {/* Azul na Conferência (pede ação); cinza nas Tips (oportunidade). */}
              {!!count && (
                <span className={cn(badge, item.path === "/settlement" ? "bg-accent text-white" : "bg-zinc-700 text-zinc-100")}>
                  {count > 99 ? "99+" : count}
                </span>
              )}
            </span>
            <span className={cn("max-w-full truncate text-[11px] leading-[13px] tracking-[-0.01em]", isActive ? "font-semibold" : "font-medium")}>
              {"short" in item ? (
                <>
                  <span className="min-[390px]:hidden">{item.short}</span>
                  <span className="hidden min-[390px]:inline">{item.label}</span>
                </>
              ) : (
                item.label
              )}
            </span>
          </NavLink>
        );
      })}
    </nav>
  );
}
