import { Warning } from "@phosphor-icons/react";
import { formatMoney, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TipOverload } from "@/api/routes/get-tips";

const pct = (v: number) => formatPercent(v / 100, { decimals: 2 });

/**
 * O que a sobrecarga quer dizer pra ESTE usuário, em duas linhas, no lugar
 * do parágrafo do canal: quanto ele já tem na aposta e quanto falta pro
 * total da regra. Quem não pegou as entradas anteriores aposta o total. O
 * botão Apostar já vem com o que falta (a API manda na stake recomendada).
 */
function overloadLines(o: TipOverload): { title: string; detail: string } {
  const title = `Sobrecarga · total ${pct(o.targetPercent)}`;
  if (o.userBets > 0) {
    const falta =
      o.remainingStake === null ? "" : o.remainingStake > 0 ? ` · falta ${formatMoney(o.remainingStake)}` : " · já completou";
    return { title, detail: `Você já tem ${formatMoney(o.userStake)} nesta aposta${falta}` };
  }
  // Só conta o que ele planilhou: entrada que o filtro de % cortou ou que
  // não deu tempo de pegar não pesa, e a stake é a do total.
  return { title, detail: "Você não pegou as anteriores · vale o total" };
}

export function TipOverloadNote({ overload, className }: { overload: TipOverload; className?: string }) {
  const { title, detail } = overloadLines(overload);
  return (
    <div className={cn("flex items-center gap-3 rounded-xl bg-warning/[0.1] px-4 py-3 text-warning", className)}>
      <Warning size={22} className="shrink-0" />
      <div className="min-w-0 text-[15px] leading-snug">
        <p className="font-semibold">{title}</p>
        <p className="truncate">{detail}</p>
      </div>
    </div>
  );
}
