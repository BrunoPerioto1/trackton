import { api } from '../apiClient';
import { unwrap } from '../request';

export interface BetToCheck {
  game: string;
  sport: string;
  market: string;
  odd: number;
}

export interface ValueResult {
  /** Odd sem margem. Null quando não deu para calcular (ver `reason`). */
  fairOdd: number | null;
  /** Por que não calculou, pronto para a tela. */
  reason: string | null;
  matches: { home: string; away: string; startsAt: string }[];
  /** Null = Pinnacle. Número = consenso de tantos preços de outras casas. */
  quotes: number | null;
  /** EV positivo abaixo disso pode ser só erro da referência (0.04 = 4%). */
  marginOfError: number;
  /** Combinada do mesmo jogo: justa estimada, a margem vale para os dois lados. */
  estimated?: boolean;
  canPush: boolean;
}

/** Odd justa da aposta. Não salva nada; cada chamada gasta 1 consulta de odds. */
export const checkValue = (bet: BetToCheck) =>
  unwrap<ValueResult>(api.value.post('check', bet, { timeout: 45_000 }));
