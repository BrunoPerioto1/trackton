import { Link } from "react-router-dom";
import { CaretRight, ClipboardText } from "@phosphor-icons/react";
import { useSettlementQueue } from "@/hooks/apostas/use-settlement";
import { usePlan } from "@/hooks/queries/use-plan";

/**
 * Atalho pra conferência no topo da lista de apostas.
 *
 * A proposta do bot não aparece na lista — ali a aposta continua "Pendente" até
 * o usuário confirmar. Sem esse aviso, o lote esperava numa tela que ele só
 * abriria se lembrasse que ela existe.
 *
 * No celular a Conferência não é aba: este aviso é a única porta. Por isso ele
 * também aparece só com apostas "Na mão" (o bot não achou o resultado).
 */
export function ConferenciaCallout() {
  const { data: fila } = useSettlementQueue();
  const { can } = usePlan();
  const n = fila?.suggestions ?? 0;
  const mao = can("settlement") ? (fila?.undecided ?? 0) : 0;
  if (!n && !mao) return null;

  return (
    <Link
      to={n ? "/settlement" : "/settlement?aba=mao"}
      className="press flex min-h-14 items-center gap-3 rounded-2xl bg-accent/[0.12] px-5 py-3 transition-colors hover:bg-accent/[0.16] sm:rounded-xl sm:border sm:border-accent/25 sm:bg-accent/[0.07] sm:px-3"
    >
      <ClipboardText size={22} className="shrink-0 text-accent-text" />
      <span className="min-w-0 flex-1 truncate text-[17px] font-medium text-foreground sm:text-sm">
        {n
          ? `${n} resultado${n === 1 ? "" : "s"} para conferir`
          : `${mao} aposta${mao === 1 ? "" : "s"} para liquidar na mão`}
      </span>
      <CaretRight size={18} className="shrink-0 text-accent-text" />
    </Link>
  );
}
