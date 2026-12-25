import { api } from '../apiClient';
import { unwrap } from '../request';
import { singleGameMarket, shortLegs } from '@/lib/bet-legs';

export type TipStatus = 'pending' | 'planilhada' | 'caiu';

export interface TipAccount {
  accountId: number;
  name: string;
  stake: number;
  /** Ainda falta planilhar nesta conta. */
  pending: boolean;
}

/** Outra casa onde a mesma tip vale (a linha "Abrir na Stake · 🏷 1,92 …"). */
export interface TipAltHouse {
  house: string;
  houseId: number;
  odd: number;
  percent: number;
  recommendedStake: number | null;
  potentialProfit: number | null;
}

export interface TipItem {
  /** Opcional: a API anterior não manda. */
  altHouses?: TipAltHouse[];
  /** A casa principal está nas recusadas do Perfil. */
  houseRefused?: boolean;
  id: number;
  createdAt: string;
  status: TipStatus;
  betId: number | null;
  house: string | null;
  /** Casa cadastrada que o nome da tip casou, quando reconhecida. */
  houseId: number | null;
  game: string | null;
  sport: string | null;
  market: string | null;
  odd: number | null;
  percent: number | null;
  /** Limite da tip por conta (🚦). */
  limit: number | null;
  /** Contas ativas na casa da tip; com 2+ o limite vale em cada uma. */
  accountCount?: number;
  /** Contas da aposta dividida. Com alguma pendente a tip segue na fila e a stake recomendada é só o que falta. */
  accounts?: TipAccount[] | null;
  recommendedStake: number | null;
  potentialProfit: number | null;
  link: string | null;
  /** "Odd mudou? ... calcule quanto vale" — calculador de odd justa. */
  calcLink: string | null;
  /** Início do jogo, do cache de eventos do provider. Null quando o confronto não foi reconhecido. */
  eventStartAt: string | null;
  isAviso: boolean;
  /** Nota "Sobrecarga: esta aposta já tem…" lida pela API e cruzada com as apostas do usuário. */
  overload?: TipOverload | null;
  text: string;
}

export interface TipOverload {
  /** aposta = a mesma aposta; lado = o mesmo lado do jogo; superodd = os dois lados de uma Super Odd. */
  kind: "aposta" | "lado" | "superodd";
  /** Nota que cita a entrada anterior: aporte = completa até a regra; extra = aposta por cima do que já saiu. */
  mode?: "aporte" | "extra" | null;
  /** % que o canal diz já ter neste lado. */
  channelPercent?: number | null;
  /**
   * livre = não pegou nenhuma entrada anterior (entrada cheia); extra = pegou, mas esta vale cheia; falta = pegou e ainda cabe;
   * completo = regra atingida; abaixo_minimo = sobra menos que o mínimo; outro_lado = pegou o outro lado da Super Odd.
   */
  reason: "livre" | "extra" | "falta" | "completo" | "abaixo_minimo" | "outro_lado";
  previousEntries: number;
  /** Entradas anteriores que o usuário planilhou. */
  userEntries: number;
  userStake: number;
  targetPercent: number | null;
  /** Quanto apostar nesta (R$); 0 = não entrar; null sem banca. */
  remainingStake: number | null;
}

export interface TipsSummary {
  pending: number;
  planilhadas: number;
  caidas: number;
  pendingStake: number;
}

export interface TipsListResponse {
  data: TipItem[];
  summary: TipsSummary;
  total: number;
  page: number;
  perPage: number;
}

export async function getTips(
  params: {
    status?: TipStatus;
    q?: string;
    houseIds?: number[];
    page?: number;
    perPage?: number;
  } = {},
) {
  const { houseIds, ...rest } = params;
  const queryParams: Record<string, string | number | undefined> = { ...rest };
  // Mesma convenção do /bets: lista separada por vírgula, independente de
  // como o axios serializaria um array.
  if (houseIds?.length) queryParams.houseIds = houseIds.join(',');

  const response = await api.tips.get<TipsListResponse>('', { params: queryParams });
  const { data, ...page } = response.data;
  return {
    ...page,
    // Múltipla fica crua: quem separa por jogo (shortLegs) precisa do texto inteiro e encurta cada parte.
    data: data.map((tip) => (tip.market && !shortLegs(tip) ? { ...tip, market: singleGameMarket(tip.market, tip.sport) } : tip)),
  };
}

export interface PlanilharTipDto {
  stake?: number;
  odd?: number;
  houseId?: number;
  /** Múltiplas contas: quanto foi em cada conta. A stake vira a soma. */
  accounts?: { accountId: number; stake: number }[];
  /** Contas que ficam para depois: a tip continua pendente com elas. */
  pendingAccounts?: { accountId: number; stake: number }[];
}

export interface PlanilharTipResult {
  bet: { id: number; accountStakes?: { name: string; pending?: boolean }[] | null };
  alreadyExisted: boolean;
  /** Somou contas que estavam pendentes numa aposta que já existia. */
  completed?: boolean;
}

export function planilharTip(id: number, overrides: PlanilharTipDto = {}) {
  return unwrap<PlanilharTipResult>(api.tips.post(`/${id}/planilhar`, overrides));
}

/** Apaga a aposta da tip e devolve ela para as pendentes. A API recusa se já tem resultado. */
export function unplanTip(id: number) {
  return unwrap(api.tips.delete(`/${id}/planilhar`));
}

export function dismissTip(id: number) {
  return unwrap(api.tips.post(`/${id}/dismiss`));
}

export function undismissTip(id: number) {
  return unwrap(api.tips.delete(`/${id}/dismiss`));
}

export interface TipCounts {
  pending: number;
  planilhadas: number;
  caidas: number;
  /** Contas que faltam nas tips planilhadas só em parte. */
  pendingAccounts?: number;
}

export async function getTipCounts() {
  const response = await api.tips.get<TipCounts>('/counts');
  return response.data;
}
