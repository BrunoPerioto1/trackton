import { CheckCircle, HourglassMedium } from "@phosphor-icons/react";
import { formatMoney } from "@/lib/format";
import { pendingAccounts } from "@/lib/tip-accounts";
import { cn } from "@/lib/utils";
import type { TipItem } from "@/api/routes/get-tips";

/** Tip dividida planilhada só em parte: o que já foi e, em cada conta que falta, o botão dela. */
export function TipAccountsProgress({
  tip,
  onPlanAccount,
  className,
}: {
  tip: TipItem;
  onPlanAccount: (accountId: number) => void;
  className?: string;
}) {
  if (!pendingAccounts(tip).length) return null;
  return (
    <ul aria-label="Contas desta tip" className={cn("divide-y divide-foreground/[0.06] rounded-xl bg-foreground/[0.045]", className)}>
      {tip.accounts!.map((a) => (
        <li key={a.accountId} className="flex min-h-[52px] items-center gap-2.5 px-3.5 py-1.5 text-[15px]">
          {a.pending ? (
            <HourglassMedium size={20} className="shrink-0 text-warning" />
          ) : (
            <CheckCircle size={20} weight="fill" className="shrink-0 text-success" />
          )}
          <span className={cn("min-w-0 flex-1 truncate", a.pending ? "text-foreground" : "text-zinc-400")}>{a.name}</span>
          <span className="shrink-0 tabular-nums text-zinc-400">{formatMoney(a.stake)}</span>
          {a.pending ? (
            <button
              type="button"
              onClick={() => onPlanAccount(a.accountId)}
              aria-label={`Planilhar ${a.name}`}
              className="press h-10 shrink-0 rounded-lg bg-success/15 px-3 text-sm font-semibold text-success"
            >
              Planilhar
            </button>
          ) : (
            <span className="shrink-0 text-sm text-success">Planilhada</span>
          )}
        </li>
      ))}
    </ul>
  );
}
