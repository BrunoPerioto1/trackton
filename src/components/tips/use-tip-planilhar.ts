import { useEffect, useState } from "react";
import { useAccountsOfHouse } from "@/hooks/queries/use-house-accounts";
import { parsePtBrNumber } from "@/lib/format";
import { defaultHouseOption, tipHouseOptions } from "@/lib/tip-houses";
import { pendingAccounts, planOneAccount } from "@/lib/tip-accounts";
import type { PlanilharTipDto, TipItem } from "@/api/routes/get-tips";

export const toInput = (value: number | null) => value?.toFixed(2).replace(".", ",") ?? "";

// Estado e contas do "Conseguiu apostar?", compartilhados pelo sheet (mobile)
// e pelo dialog (desktop) — as duas telas fazem a mesma pergunta, só o
// invólucro muda.
// `initial` vem do "Odd mudou?": a stake e a odd de agora substituem as da tip,
// e o bloco da odd já abre — a odd diferente é o motivo de estar ali.
export function useTipPlanilhar(tip: TipItem, initial?: { stake: number | null; odd: number }) {
  // Onde a pessoa apostou: a casa da tip ou uma alternativa ("Abrir na Stake").
  // Cada uma tem odd e stake próprias; escolher preenche as duas.
  const houseOptions = tipHouseOptions(tip);
  const [houseOption, setHouseOption] = useState(initial ? 0 : defaultHouseOption(tip));
  const start = houseOptions[houseOption];
  // Já planilhada em parte: aqui só entram as contas que faltam, com a stake
  // de cada uma (a do "Odd mudou?" é da tip inteira).
  const missing = pendingAccounts(tip);
  const partial = missing.length > 0;
  const [stake, setStake] = useState(toInput((partial ? null : initial?.stake) ?? start.recommendedStake));
  const [odd, setOdd] = useState(toInput(initial?.odd ?? start.odd));
  const [houseIds, setHouseIds] = useState<number[]>(
    !start.main && start.houseId ? [start.houseId] : [],
  );
  const [editing, setEditing] = useState(initial !== undefined);

  const pickHouse = (index: number) => {
    const option = houseOptions[index];
    if (!option) return;
    setHouseOption(index);
    setStake(toInput(option.recommendedStake));
    setOdd(toInput(option.odd));
    // Na principal o servidor já sabe a casa (e lê a editada no bot).
    setHouseIds(!option.main && option.houseId ? [option.houseId] : []);
  };

  // Múltiplas contas: com 2+ ativas na casa escolhida dá pra dividir, mas a
  // conta seguinte só entra no que passar do 🚦 da anterior (R$ 70 com
  // limite de R$ 50 = R$ 50 + R$ 20; cabendo numa, vai numa só). Mexer numa
  // parte abre a divisão manual e a stake vira a soma delas.
  const option = houseOptions[houseOption];
  const effectiveHouseId = houseIds[0] ?? option?.houseId ?? null;
  const house = useAccountsOfHouse(effectiveHouseId);
  const activeAccounts = partial ? missing.map((a) => ({ id: a.accountId, name: a.name })) : house.active;
  const multi = partial || house.multi;
  const activeKey = activeAccounts.map((a) => a.id).join(",");
  const startSplit = partial ? Object.fromEntries(missing.map((a) => [a.accountId, toInput(a.stake)])) : null;
  const [accountIds, setAccountIds] = useState<number[]>([]);
  const [customSplit, setCustomSplit] = useState<Record<number, string> | null>(startSplit);
  useEffect(() => {
    setAccountIds(activeAccounts.map((a) => a.id));
    setCustomSplit(startSplit);
    // activeKey resume a lista: a referência muda a cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey]);
  const chosen = activeAccounts.filter((a) => accountIds.includes(a.id));

  const toggleAccount = (id: number) => {
    setCustomSplit(null);
    setAccountIds((ids) => (ids.includes(id) ? (ids.length > 1 ? ids.filter((x) => x !== id) : ids) : [...ids, id]));
  };
  const setAccountStake = (id: number, value: string) => {
    const next = { ...(customSplit ?? Object.fromEntries(parts.map((p) => [p.accountId, toInput(p.stake)]))), [id]: value };
    setCustomSplit(next);
    const total = chosen.reduce((sum, a) => sum + Math.round(parsePtBrNumber(next[a.id] ?? "") * 100), 0) / 100;
    setStake(toInput(total));
  };
  // Mexer no total volta pra partes iguais.
  const setStakeTotal = (value: string) => {
    setCustomSplit(null);
    setStake(value);
  };

  const stakeValue = parsePtBrNumber(stake);
  const oddValue = parsePtBrNumber(odd);
  // O 🚦 do canal é só da casa principal.
  const perAccount = option?.main ? tip.limit : null;
  const parts = multi ? allocate(stakeValue, chosen, perAccount, customSplit) : [];
  // Dividida de fato: 2+ contas com parte (vai pelo modal de confirmação).
  const split = parts.length >= 2;
  const valid =
    stakeValue > 0 && oddValue > 1 && (!multi || (parts.length > 0 && parts.every((p) => p.stake > 0)));

  const overrides = (): PlanilharTipDto => ({
    stake: stakeValue,
    odd: oddValue,
    ...(houseIds[0] ? { houseId: houseIds[0] } : {}),
    ...(multi && parts.length ? { accounts: parts.map((p) => ({ accountId: p.accountId, stake: p.stake })) } : {}),
  });

  // Só esta conta agora; as outras ficam pendentes na tip.
  const overridesFor = (accountId: number): PlanilharTipDto => ({
    odd: oddValue,
    ...(houseIds[0] ? { houseId: houseIds[0] } : {}),
    ...planOneAccount(parts, accountId),
  });

  return {
    partial,
    done: partial ? (tip.accounts ?? []).filter((a) => !a.pending) : [],
    overridesFor,
    houseOptions,
    houseOption,
    pickHouse,
    stake,
    setStake: setStakeTotal,
    odd,
    setOdd,
    houseIds,
    setHouseIds,
    editing,
    setEditing,
    stakeValue,
    oddValue,
    valid,
    retorno: stakeValue * oddValue,
    overrides,
    // Múltiplas contas
    multi,
    split,
    chosenCount: chosen.length,
    activeAccounts,
    accountIds,
    toggleAccount,
    parts,
    customSplit: customSplit !== null,
    setAccountStake,
    resetSplit: () => setCustomSplit(null),
  };
}

export type TipPlanilharForm = ReturnType<typeof useTipPlanilhar>;

export interface AccountPart {
  accountId: number;
  name: string;
  stake: number;
}

// Mesma regra da API: enche a primeira conta até o limite e o resto vai pra
// seguinte, só nas contas que precisar (o que passar do limite somado fica na
// última). Com divisão ajustada, cada conta fica com o que foi digitado.
function allocate(
  total: number,
  accounts: { id: number; name: string }[],
  limit: number | null,
  custom: Record<number, string> | null,
): AccountPart[] {
  if (!accounts.length) return [];
  if (custom)
    return accounts
      .filter((a) => a.id in custom)
      .map((a) => ({ accountId: a.id, name: a.name, stake: parsePtBrNumber(custom[a.id] ?? "") || 0 }));
  let left = Math.round((total || 0) * 100);
  const perAccount = limit !== null && limit > 0 ? Math.round(limit * 100) : left;
  const n = perAccount > 0 && left > perAccount ? Math.min(accounts.length, Math.ceil(left / perAccount)) : 1;
  return accounts.slice(0, n).map((a, i) => {
    const cents = i === n - 1 ? left : Math.min(left, perAccount);
    left -= cents;
    return { accountId: a.id, name: a.name, stake: cents / 100 };
  });
}
