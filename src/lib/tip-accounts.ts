import type { PlanilharTipDto, TipAccount, TipItem } from "../api/routes/get-tips";

/** Contas que faltam numa tip já planilhada em parte; vazio nas outras. */
export function pendingAccounts(tip: Pick<TipItem, "status" | "accounts">): TipAccount[] {
  return tip.status === "pending" ? (tip.accounts ?? []).filter((a) => a.pending) : [];
}

/** Muda quando uma conta é planilhada: o painel recomeça só com as que faltam. */
export const tipPanelKey = (tip: Pick<TipItem, "id" | "status" | "accounts">) =>
  [tip.id, tip.status, ...pendingAccounts(tip).map((a) => a.accountId)].join("-");

const part = ({ accountId, stake }: { accountId: number; stake: number }) => ({ accountId, stake });

/** Planilha uma conta agora e deixa as outras pendentes na própria tip. */
export function planOneAccount(parts: { accountId: number; stake: number }[], accountId: number): PlanilharTipDto {
  const rest = parts.filter((p) => p.accountId !== accountId).map(part);
  return {
    accounts: parts.filter((p) => p.accountId === accountId).map(part),
    ...(rest.length ? { pendingAccounts: rest } : {}),
  };
}

/** Reparte um total novo entre as contas na mesma proporção, em centavos; a última fica com a sobra. */
export function scaleAccounts(accounts: { accountId: number; stake: number }[], total: number) {
  const sum = accounts.reduce((acc, a) => acc + a.stake, 0);
  let left = Math.round(total * 100);
  return accounts.map((a, i) => {
    const cents = i === accounts.length - 1 ? left : Math.min(left, Math.round((a.stake / sum) * total * 100));
    left -= cents;
    return { accountId: a.accountId, stake: cents / 100 };
  });
}
