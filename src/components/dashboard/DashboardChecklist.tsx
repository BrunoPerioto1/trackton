import { Link } from "react-router-dom";
import { CheckCircle, Circle, CaretRight } from "@phosphor-icons/react";
import { useMe } from "@/hooks/queries/use-me";
import { useHouseBalances } from "@/hooks/queries/use-houses";
import { cn } from "@/lib/utils";
import { SectionLabel } from "@/components/ui/section-label";

interface Step {
  label: string;
  hint: string;
  /** No celular: uma linha dizendo pra que serve o passo. */
  purpose: string;
  href: string;
  done: boolean;
}

/**
 * Estado vazio do dashboard: em vez de "nenhuma aposta", os passos que levam
 * até a primeira métrica. Cada passo sabe se já foi feito pelos dados que o
 * app já tem (/users/me e saldos das casas).
 */
export function DashboardChecklist({ mobile = false }: { mobile?: boolean }) {
  const { me } = useMe();
  const { data: balances } = useHouseBalances();

  // A aposta vem antes da banca e do depósito: primeiro a pessoa vê o print
  // virar planilha (a promessa da landing), depois configura.
  const steps: Step[] = [
    {
      label: "Vincular o Telegram",
      hint: "Mande o print da aposta pro bot e ela vira planilha.",
      purpose: "Para receber as tips no privado",
      href: "/profile/telegram",
      done: !!me?.telegramUserId,
    },
    {
      label: "Mandar o primeiro print",
      hint: "Pro bot ou aqui, em Nova aposta: a IA lê e preenche.",
      purpose: "O bot lê o bilhete e você confere",
      href: "/bets",
      done: false,
    },
    {
      label: "Definir a banca",
      hint: "A stake recomendada e as unidades saem dela.",
      purpose: "É dela que sai o valor de cada tip",
      href: "/profile/preferences",
      done: Number(me?.stake ?? 0) > 0,
    },
    {
      label: "Registrar um depósito numa casa",
      hint: "É o que faz o saldo e a banca acumulada baterem.",
      purpose: "Para o saldo bater com o da casa",
      href: "/houses",
      done: (balances ?? []).some((h) => Number(h.totalDeposit) > 0),
    },
  ];
  const doneCount = steps.filter((s) => s.done).length;

  if (mobile) {
    return (
      <div className="animate-fade-in">
        <div className="flex items-baseline justify-between">
          <h2 className="text-2xl font-semibold tracking-tight">Comece por aqui</h2>
          <span className="text-[15px] font-medium text-zinc-400 tabular-nums">{doneCount} de {steps.length}</span>
        </div>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-foreground/[0.08]" aria-hidden="true">
          <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
        </div>
        <ol className="mt-5 overflow-hidden rounded-2xl bg-foreground/[0.045] divide-y divide-foreground/[0.06]">
          {steps.map((step) => (
            <li key={step.href}>
              <Link to={step.href} className="press flex items-center gap-4 px-4 py-4">
                {step.done ? (
                  <CheckCircle size={26} className="shrink-0 text-success" aria-label="feito" />
                ) : (
                  <Circle size={26} className="shrink-0 text-zinc-500" aria-label="pendente" />
                )}
                <span className={cn("min-w-0 flex-1", step.done && "opacity-50")}>
                  <span className={cn("block text-[17px] font-semibold", step.done && "line-through")}>{step.label}</span>
                  <span className="block text-sm text-zinc-400">{step.purpose}</span>
                </span>
                {!step.done && <CaretRight size={16} className="shrink-0 text-zinc-500" />}
              </Link>
            </li>
          ))}
        </ol>
        <div className="mt-8 px-1">
          <h3 className="text-[17px] font-semibold">Seu lucro aparece aqui</h3>
          <p className="mt-1 text-[15px] leading-relaxed text-zinc-400">
            Assim que a primeira aposta for liquidada, esta tela mostra o lucro do período e o dia a dia.
          </p>
        </div>
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-lg rounded-xl border border-foreground/[0.07] bg-foreground/[0.015] shadow-card p-5 animate-fade-in">
      <SectionLabel as="p" className="px-0">{`Primeiros passos · ${doneCount} de ${steps.length}`}</SectionLabel>
      <h3 className="mt-1 text-lg font-semibold">Seu dashboard aparece com a primeira aposta</h3>
      <ol className="mt-4 space-y-1">
        {steps.map((step) => (
          <li key={step.href}>
            <Link
              to={step.href}
              className={cn(
                "press flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-foreground/[0.04] transition-colors",
                step.done && "opacity-55",
              )}
            >
              {step.done ? (
                <CheckCircle size={20} weight="fill" className="shrink-0 text-success" aria-label="feito" />
              ) : (
                <Circle size={20} className="shrink-0 text-zinc-500" aria-label="pendente" />
              )}
              <span className="min-w-0 flex-1">
                <span className={cn("block text-sm font-medium", step.done && "line-through")}>{step.label}</span>
                <span className="block text-xs text-zinc-400">{step.hint}</span>
              </span>
              {!step.done && <CaretRight size={14} className="shrink-0 text-zinc-500" />}
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
