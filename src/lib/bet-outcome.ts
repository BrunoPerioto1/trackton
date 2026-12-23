import { ResultIdEnum, type BetItem } from "@/api/routes/get-bets";

export type Outcome = "green" | "red" | "void" | "pending";

/** Cashout vale pelo sinal do que voltou; meia ganha/perdida contam como green/red. */
export function outcomeOf(bet: BetItem): Outcome {
  const profit = Number(bet.profit ?? 0);
  switch (bet.resultId) {
    case ResultIdEnum.PENDING:
      return "pending";
    case ResultIdEnum.WON:
    case ResultIdEnum.HALF_WON:
      return "green";
    case ResultIdEnum.LOST:
    case ResultIdEnum.HALF_LOST:
      return "red";
    case ResultIdEnum.CANCELED:
      return "void";
    default:
      return profit > 0 ? "green" : profit < 0 ? "red" : "void";
  }
}
