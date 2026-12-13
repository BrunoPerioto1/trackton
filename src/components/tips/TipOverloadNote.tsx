import { Warning } from "@phosphor-icons/react";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TipOverload } from "@/api/routes/get-tips";

/**
 * O que a sobrecarga quer dizer pra ESTE usuário, em duas linhas, no lugar
 * do parágrafo do canal. A API casa cada entrada anterior com as tips que ele
 * planilhou: a que o filtro de % cortou ou que não deu tempo de pegar não
 * pesa. O botão Apostar já vem com o que falta (stake recomendada).
 */
function overloadLines(o: TipOverload): { title: string; detail: string; stop: boolean } {
  const where = o.kind === "aposta" ? "nesta aposta" : "neste lado";
  if (o.kind === "superodd")
    return o.reason === "outro_lado"
      ? { title: "Super Odd · não entre", detail: "Você já pegou o outro lado", stop: true }
      : { title: "Super Odd", detail: "Você não pegou o outro lado · pode entrar", stop: false };
  if (o.reason === "livre")
    return { title: "Sobrecarga", detail: "Você não pegou as anteriores · entrada cheia", stop: false };
  const tem = `Você já tem ${formatMoney(o.userStake)} ${where}`;
  if (o.reason === "completo") return { title: "Sobrecarga · não entre", detail: `${tem} · regra atingida`, stop: true };
  if (o.reason === "abaixo_minimo")
    return { title: "Sobrecarga · não entre", detail: `${tem} · sobra menos que o mínimo`, stop: true };
  return {
    title: "Sobrecarga",
    detail: o.remainingStake !== null ? `${tem} · falta ${formatMoney(o.remainingStake)}` : tem,
    stop: false,
  };
}

export function TipOverloadNote({ overload, className }: { overload: TipOverload; className?: string }) {
  const { title, detail, stop } = overloadLines(overload);
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-xl px-4 py-3",
        stop ? "bg-danger/[0.1] text-danger" : "bg-warning/[0.1] text-warning",
        className,
      )}
    >
      <Warning size={22} className="shrink-0" />
      <div className="min-w-0 text-[15px] leading-snug">
        <p className="font-semibold">{title}</p>
        <p className="truncate">{detail}</p>
      </div>
    </div>
  );
}
