import { useQuery } from "@tanstack/react-query";
import { getHouseAccounts, type HouseAccountDto } from "@/api/routes/house-accounts";

export const HOUSE_ACCOUNTS_KEY = ["house-accounts"] as const;

const EMPTY: HouseAccountDto[] = [];

/** Todas as contas do usuário, de todas as casas. Lista pequena, muda pouco. */
export function useHouseAccounts() {
  const query = useQuery({ queryKey: HOUSE_ACCOUNTS_KEY, queryFn: getHouseAccounts, staleTime: 60_000 });
  return { ...query, data: query.data ?? EMPTY };
}

/** Contas de uma casa e as ativas (as que contam no limite e na divisão). */
export function useAccountsOfHouse(houseId: number | null | undefined) {
  const { data } = useHouseAccounts();
  const all = houseId == null ? EMPTY : data.filter((a) => a.houseId === houseId);
  const active = all.filter((a) => a.isActive);
  return { all, active, multi: active.length >= 2 };
}
