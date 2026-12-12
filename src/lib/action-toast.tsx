import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type TouchEvent } from "react";
import { toast as sonnerToast } from "sonner";
import { Check, CheckCircle, ArrowCounterClockwise, Trash, Copy, Question, Warning, X, XCircle, type Icon as PhosphorIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

export { Check, CheckCircle, ArrowCounterClockwise, Trash, Copy, X };

type ActionToastIcon = PhosphorIcon;

interface ActionToastAction {
  label: string;
  onClick: () => void;
}

interface ActionToastSuccessOptions {
  title: ReactNode;
  description?: ReactNode;
  action?: ActionToastAction;
  icon?: ActionToastIcon;
  /** Texto longo precisa de mais tempo que o padrão de 1.5s. */
  duration?: number;
}

interface ActionToastErrorOptions {
  description: ReactNode;
  title?: ReactNode;
  /** Texto longo precisa de mais tempo que o padrão de 2.4s. */
  duration?: number;
}

const SUCCESS_DURATION = 1500;
const SUCCESS_WITH_ACTION_DURATION = 3000;
const ERROR_DURATION = 2400;

function ActionToastCard({
  variant,
  icon: Icon,
  title,
  description,
  action,
  onClose,
}: {
  variant: "success" | "error";
  icon: ActionToastIcon;
  title: ReactNode;
  description?: ReactNode;
  action?: ActionToastAction;
  onClose: () => void;
}) {
  const isError = variant === "error";
  return (
    <div
      role={isError ? "alert" : "status"}
      className={cn(
        "relative flex w-full items-start gap-2.5 overflow-hidden rounded-[14px] border py-3 pl-4 pr-3 sm:w-[380px] sm:rounded-xl",
        isError ? "bg-card border-danger/30" : "bg-card border-foreground/15"
      )}
      style={{ boxShadow: "var(--shadow-lg)" }}
    >
      <span
        className={cn("absolute left-0 top-3.5 bottom-3.5 w-0.5 rounded-full", isError ? "bg-danger" : "bg-foreground")}
      />
      <span
        className={cn(
          "flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[9px] sm:h-7 sm:w-7 sm:rounded-lg",
          isError ? "bg-danger/15" : "bg-foreground/[0.09]"
        )}
      >
        <Icon size={16} weight="bold" className={cn("sm:!w-[15px] sm:!h-[15px]", isError ? "text-danger" : "text-foreground")} />
      </span>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className={cn("text-sm font-medium leading-tight sm:text-sm", isError ? "text-danger" : "text-foreground")}>
          {title}
        </p>
        {description && (
          <p
            className={cn(
              "mt-0.5 text-sm leading-snug sm:text-sm",
              isError ? "text-foreground/60" : "text-foreground/50"
            )}
          >
            {description}
          </p>
        )}
      </div>
      {action && (
        <button
          type="button"
          onClick={() => {
            onClose();
            action.onClick();
          }}
          className="h-9 shrink-0 self-center rounded-lg border border-foreground/20 bg-transparent px-3 text-sm font-medium text-foreground/90 transition-colors hover:bg-foreground/[0.06] sm:h-7"
        >
          {action.label}
        </button>
      )}
      <button
        type="button"
        onClick={onClose}
        aria-label="Fechar"
        className="mt-0.5 shrink-0 self-start p-1 text-foreground/40 transition-colors hover:text-foreground/70"
      >
        <X size={16} className="sm:!w-3.5 sm:!h-3.5" />
      </button>
    </div>
  );
}

/* ── Celular ──────────────────────────────────────────────────────────────
   Aviso do "mobile enxuto" (frame "Aviso desfazer" do trackton.pen): um por
   vez, logo acima da barra de baixo, card escuro com ícone, uma linha e a ação
   em azul. Sem o sonner: nada de pilha, medição de altura ou timers por
   toast — o novo substitui o anterior na hora e entra em ~180ms. */

interface MobileToast {
  id: number;
  variant: "success" | "error";
  icon: ActionToastIcon;
  title: ReactNode;
  description?: ReactNode;
  action?: ActionToastAction;
  duration: number;
}

const DANGER_ICONS = new Set<ActionToastIcon>([Trash, X, XCircle]);

let seq = 0;
let current: MobileToast | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const getCurrent = () => current;

function showMobile(t: Omit<MobileToast, "id">) {
  current = { ...t, id: ++seq };
  emit();
  return current.id;
}

function dismissMobile(id?: number) {
  if (!current || (id !== undefined && current.id !== id)) return;
  current = null;
  emit();
}

// Na hora da chamada, não no import: o mesmo app vira desktop ao girar o tablet.
const isMobileNow = () => typeof window !== "undefined" && window.matchMedia("(max-width: 639px)").matches;

export function MobileToaster() {
  const toast = useSyncExternalStore(subscribe, getCurrent, () => null);
  // O que está na tela: fica um instante depois de sair do store pra animar a saída.
  const [shown, setShown] = useState<MobileToast | null>(null);
  const [leaving, setLeaving] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (toast) {
      setShown(toast);
      setLeaving(false);
      const timer = setTimeout(() => dismissMobile(toast.id), toast.duration);
      return () => clearTimeout(timer);
    }
    setLeaving(true);
    const timer = setTimeout(() => setShown(null), 140);
    return () => clearTimeout(timer);
  }, [toast]);

  // O botão flutuante (.fab-lift) lê isso pra sair da frente do aviso.
  useEffect(() => {
    const root = document.documentElement;
    if (shown && !leaving) root.dataset.toast = "on";
    else delete root.dataset.toast;
  }, [shown, leaving]);

  if (!shown) return null;
  const isError = shown.variant === "error";
  const Icon = shown.icon;
  // Vermelho pro que tirou algo (erro, excluir, caiu); cinza pra dúvida; verde pro resto.
  const tone = isError || DANGER_ICONS.has(Icon) ? "text-[#F87171]" : Icon === Question ? "text-[#A1A1AA]" : "text-[#4ADE80]";
  // "Sucesso"/"Erro" genéricos não dizem nada numa linha só: o detalhe vira a linha.
  const generic = typeof shown.title === "string" && /^(sucesso|erro)$/i.test(shown.title) && !!shown.description;
  const line = generic ? shown.description : shown.title;
  const detail = generic ? undefined : shown.description;

  // Arrastar pra baixo ou pro lado tira o aviso.
  const onTouchStart = (e: TouchEvent) => {
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e: TouchEvent) => {
    const t = touch.current;
    touch.current = null;
    if (!t) return;
    const dx = e.changedTouches[0].clientX - t.x;
    const dy = e.changedTouches[0].clientY - t.y;
    if (dy > 24 || Math.abs(dx) > 48) dismissMobile(shown.id);
  };

  return (
    <div className="mobile-toast-slot pointer-events-none fixed inset-x-4 z-[100] sm:hidden" aria-live={isError ? "assertive" : "polite"}>
      <div
        key={shown.id}
        role={isError ? "alert" : "status"}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        className={cn(
          "pointer-events-auto flex items-center gap-2.5 rounded-xl bg-[#27272A] px-4 py-3 text-[#F2F2F4] shadow-[0_6px_18px_rgba(0,0,0,0.5)]",
          leaving ? "animate-toast-out" : "animate-toast-in",
        )}
      >
        <Icon size={18} weight="bold" className={cn("shrink-0", tone)} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium leading-snug">{line}</p>
          {detail && <p className="mt-0.5 text-[13px] leading-snug text-[#A1A1AA]">{detail}</p>}
        </div>
        {shown.action && (
          <button
            type="button"
            onClick={() => {
              dismissMobile(shown.id);
              shown.action!.onClick();
            }}
            className="-my-2 -mr-2 shrink-0 px-2 py-2 text-sm font-semibold text-[#60A5FA] active:opacity-60"
          >
            {shown.action.label}
          </button>
        )}
      </div>
    </div>
  );
}


export const actionToast = {
  success({ title, description, action, icon = CheckCircle, duration }: ActionToastSuccessOptions) {
    const ms = duration ?? (action ? SUCCESS_WITH_ACTION_DURATION : SUCCESS_DURATION);
    if (isMobileNow()) return showMobile({ variant: "success", icon, title, description, action, duration: ms });
    return sonnerToast.custom(
      (id) => (
        <ActionToastCard
          variant="success"
          icon={icon}
          title={title}
          description={description}
          action={action}
          onClose={() => sonnerToast.dismiss(id)}
        />
      ),
      { duration: ms }
    );
  },
  error({ title = "Erro", description, duration }: ActionToastErrorOptions) {
    if (isMobileNow()) return showMobile({ variant: "error", icon: Warning, title, description, action: undefined, duration: duration ?? ERROR_DURATION });
    return sonnerToast.custom(
      (id) => (
        <ActionToastCard variant="error" icon={Warning} title={title} description={description} onClose={() => sonnerToast.dismiss(id)} />
      ),
      { duration: duration ?? ERROR_DURATION }
    );
  },
};
