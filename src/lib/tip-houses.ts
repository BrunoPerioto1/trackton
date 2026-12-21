import type { TipItem } from "../api/routes/get-tips";
import { pendingAccounts } from "./tip-accounts";

/** Uma casa onde dá pra pegar a tip: a principal ou uma alternativa. */
export interface TipHouseOption {
  house: string | null;
  /** null na principal não reconhecida: o servidor resolve pelo texto. */
  houseId: number | null;
  odd: number | null;
  recommendedStake: number | null;
  main: boolean;
  refused: boolean;
}

export function tipHouseOptions(tip: TipItem): TipHouseOption[] {
  return [
    {
      house: tip.house,
      houseId: tip.houseId,
      odd: tip.odd,
      recommendedStake: tip.recommendedStake,
      main: true,
      refused: !!tip.houseRefused,
    },
    // Já planilhada em parte: as contas que faltam são da casa da aposta.
    ...(pendingAccounts(tip).length ? [] : (tip.altHouses ?? [])).map((alt) => ({
      house: alt.house,
      houseId: alt.houseId,
      odd: alt.odd,
      recommendedStake: alt.recommendedStake,
      main: false,
      refused: false,
    })),
  ];
}

/** Casa recusada no Perfil com alternativa: já começa na alternativa. */
export function defaultHouseOption(tip: TipItem): number {
  return tip.houseRefused && tip.altHouses?.length && !pendingAccounts(tip).length ? 1 : 0;
}
