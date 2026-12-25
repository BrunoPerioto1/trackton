import { api } from '../apiClient';
import { unwrap } from '../request';
import { ResultIdEnum, finalizeMultipleBets } from './get-bets';

/** Espelho de settlement/legs.ts da API: cada seleção avaliada e os números dela. */
export interface SettlementLeg {
  outcome: 'WON' | 'LOST' | 'VOID' | 'HALF_WON' | 'HALF_LOST' | 'UNKNOWN';
  title: string | null;
  text: string;
  /** Só em múltipla de jogos diferentes. */
  game: string | null;
  visual:
    | {
        kind: 'count';
        unit: string;
        sport: string | null;
        value: number;
        line: number;
        operator: 'OVER' | 'UNDER' | 'AT_LEAST';
        who: string | null;
        scope: string;
        /** Vermelhos dentro de `value`: cada um vale 2. */
        reds?: number;
      }
    | {
        kind: 'score';
        unit: string;
        sport: string | null;
        home: string;
        away: string;
        homeScore: number;
        awayScore: number;
        scope: string;
        handicap?: { side: 'HOME' | 'AWAY'; line: number };
      }
    | { kind: 'periods'; home: string; away: string; rows: { label: string; homeScore: number; awayScore: number }[] }
    | { kind: 'double'; who: string; values: { unit: string; value: number }[] }
    | { kind: 'winner'; who: string }
    | null;
}

export interface SettlementSuggestion {
  betId: number;
  houseName?: string | null;
  game: string;
  market: string;
  /** Opcional: a API anterior não manda. */
  sport?: string | null;
  stake: number;
  odd: number;
  eventStartAt: string | null;
  /** Resultado proposto. Só vira oficial depois que o usuário confirma. */
  suggestedResultId: ResultIdEnum;
  /** Como o sistema chegou nesse resultado: "3 gols no jogo, mais de 2.5". */
  explanation: string;
  /** Seleções avaliadas, pro desenho. Vazio em proposta de API antiga. */
  legs?: SettlementLeg[] | null;
  homeScore: number | null;
  awayScore: number | null;
}

export interface ComputeSummary {
  /** Apostas com placar que entraram neste lote. */
  analyzed: number;
  suggested: number;
  /** Tinham placar, mas o bot não soube resolver: seguem pendentes. */
  undecided: number;
  /**
   * O backend recalcula em lotes. `true` significa que o lote encheu e ainda
   * sobrou aposta esperando — dá pra chamar compute de novo pro resto.
   */
  hasMore: boolean;
}

/** Recalcula as sugestões. Não altera resultado nenhum. */
export function computeSettlement() {
  return unwrap<ComputeSummary>(api.settlement.post('compute'));
}

export function getSettlementSuggestions() {
  return unwrap<SettlementSuggestion[]>(api.settlement.get('suggestions'));
}

/** Planilha as sugestões aceitas — é o que finalmente mexe no lucro. */
export function confirmSettlement(betIds: number[]) {
  return unwrap<{ confirmed: number }>(
    api.settlement.post('confirm', { betIds }),
  );
}

/**
 * Desfazer do Confirmar: as apostas voltam a Pendente (mesmo caminho do
 * desfazer de Apostas). Com placar, a fila recalcula a proposta sozinha.
 */
export function revertSettlement(betIds: number[]) {
  return finalizeMultipleBets({ betIds, resultId: ResultIdEnum.PENDING });
}

/** "Liquidar na mão" em lote: as que o bot não resolveu, com o resultado escolhido. */
export function settleManually(betIds: number[], resultId: ResultIdEnum) {
  return finalizeMultipleBets({ betIds, resultId });
}

/** Desfazer do "Liquidar na mão": de volta a Pendente, e à lista do que espera você. */
export function revertManualSettlement(betIds: number[]) {
  return finalizeMultipleBets({ betIds, resultId: ResultIdEnum.PENDING });
}

export function dismissSettlement(betIds: number[]) {
  return unwrap<{ dismissed: number }>(
    api.settlement.post('dismiss', { betIds }),
  );
}

/**
 * Contadores da fila. Vêm do banco, não da resposta do último compute — por
 * isso sobrevivem a um F5, que era o que fazia os avisos de fila restante e de
 * aposta sem proposta sumirem da tela.
 */
export interface SettlementQueue {
  /** Apostas ainda pendentes do usuário. */
  pending: number;
  /** Pendentes de jogo que já acabou: o número do menu de Apostas. */
  overdue: number;
  /** Pendentes com placar esperando cálculo: o que entra no próximo lote. */
  settleable: number;
  /** Propostas aguardando confirmação. */
  suggestions: number;
  /** Analisadas que o bot não soube resolver. Seguem pendentes. */
  undecided: number;
  /** Quantas a API acabou de calcular sozinha nesta chamada (placar novo). */
  computed: number;
  hasMore: boolean;
}

export function getSettlementQueue() {
  return unwrap<SettlementQueue>(api.settlement.get('queue'));
}

/** Apostas com jogo encerrado que o bot não soube resolver. */
export interface SettlementReviewItem {
  betId: number;
  houseName?: string | null;
  game: string;
  market: string;
  /** Opcional: a API anterior não manda. */
  sport?: string | null;
  stake: number | string;
  odd: number | string;
  eventStartAt: string | null;
  /** Código do motivo (settlement.types.ts da API): "DADO_INDISPONIVEL"... */
  reason: string | null;
  explanation: string;
  homeScore: number | null;
  awayScore: number | null;
}

export function getSettlementReview() {
  return unwrap<SettlementReviewItem[]>(api.settlement.get('review'));
}
