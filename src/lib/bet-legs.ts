// Múltipla de vários jogos, uma linha por jogo com o palpite dele. A aposta
// chega num texto só, com todos os jogos e depois todos os palpites:
//
//   "Sevilla x Racing / Galatasaray x Alanyaspor · Sevilla FC / Galatasaray - Resultado final (1X2)"
//
// Só exibição: quem liga palpite a jogo pra liquidar é a API (multi-event.ts).
// Na dúvida de qual palpite é de qual jogo, não chuta: lista os jogos e deixa os
// palpites juntos, como vieram.

import { shortMarket, withoutDefaults } from "./tip-market";

export interface BetLeg {
  /** Nulo quando o bilhete só cita o time, sem o confronto. */
  game: string | null;
  market: string | null;
}

export interface BetLegs {
  count: number;
  legs: BetLeg[];
  /** Palpites que não deu pra separar por jogo. */
  shared: string | null;
}

const MULTI = /^múltipla \((\d+) jogos\)$/i;
const VERSUS = /\s(?:x|vs\.?)\s/i;

// Palpite de mais de um jogo ("Vasco e Sport vencem", "gols em cada partida") ou
// só o nome do tipo, solto no fim: não é o palpite do jogo daquela posição.
const FOR_ALL = /\b(?:vencem|vencerem|devem vencer|em cada|cada jogo|todos os jogos|(?:nos|em) \d+ jogos)\b/i;
const ONLY_LABEL = /^(?:resultado final|total de \p{L}+|amb[ao]s marcam|vencedor)$/iu;

// Tipo não tem linha nem resposta: "Mais de 2.5 gols" no fim é mais um palpite.
const isLabel = (text: string) =>
  !/\d|^(?:sim|não|empate)$|\b(?:vencem?|ganham?)\b/i.test(text.replace(/1x2|3 vias|vence sem sofrer gol|[1-4]º (?:tempo|quarto|set|mapa|período)/gi, ""));

const PERIOD = / - [1-4]º (?:tempo|quarto|set|mapa|período)$/i;

const split = (text: string) => text.split(/\s+\/\s+/).map((part) => part.trim()).filter(Boolean);

/** "A x B / C x D". Dupla de tênis ("Fulano / Beltrano x ...") não passa. */
function gamesOf(text: string): string[] | null {
  const games = split(text);
  return games.length > 1 && games.every((game) => VERSUS.test(` ${game} `)) ? games : null;
}

export function isMultiGame(game: string): boolean {
  return MULTI.test(game.trim()) || gamesOf(game) !== null;
}

/** Um palpite por jogo, cada um com o seu tipo. Nulo quando a conta não fecha. */
function selectionsOf(text: string, count: number): string[] | null {
  const parts = split(text);
  const bare = (part: string) => !part.includes(" - ") && !part.includes(":");

  // Palpites e depois os tipos: "Mais de 4,5 / River Plate - Total de gols / Resultado final".
  // O tipo pode trazer o período ("Não sofre gol - 1º tempo") e o palpite a
  // resposta ("Ironi Nesher não sofre gol: Não").
  const fits = (part: string, i: number) =>
    i === count - 1 ? part.includes(" - ") : !part.replace(i < count ? "" : PERIOD, "").includes(" - ");
  if (parts.length === 2 * count - 1 && parts.every(fits)) {
    const [last, ...label] = parts[count - 1].split(" - ");
    const picks = [...parts.slice(0, count - 1), last];
    const labels = [label.join(" - "), ...parts.slice(count)];
    return labels.every(isLabel) ? picks.map((pick, i) => `${pick} - ${labels[i]}`) : null;
  }
  if (parts.length !== count || parts.some((part) => FOR_ALL.test(part))) return null;
  if (ONLY_LABEL.test(parts[count - 1]) && parts[count - 1] !== parts[count - 2]) return null;

  // Tipo só no último palpite vale pra todos: "Sim / Sim - Ambas marcam". Frase
  // com verbo já diz o que é ("Vasco vence / Sim - Ambas marcam").
  const [, ...label] = parts[count - 1].split(" - ");
  const sharesLabel = label.length > 0 && parts.slice(0, -1).every((part) => bare(part) && !/\b(?:venc|ganha|classific|marca)/i.test(part));
  return sharesLabel ? parts.map((part, i) => (i < count - 1 ? `${part} - ${label.join(" - ")}` : part)) : parts;
}

const words = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 3);

/**
 * Jogo de cada palpite: o do time citado e, sem time, o da mesma posição. Nulo
 * se dois palpites caem no mesmo jogo.
 */
function matchGames(games: string[], selections: string[]): number[] | null {
  const gameWords = games.map((game) => new Set(words(game)));
  const indexes = selections.map((selection, position) => {
    // Palavra que está em mais de um jogo ("Manchester") não identifica nenhum.
    const cited = new Set(
      words(selection)
        .map((word) => gameWords.flatMap((set, i) => (set.has(word) ? [i] : [])))
        .filter((found) => found.length === 1)
        .map(([i]) => i),
    );
    if (cited.size === 0 || cited.has(position)) return position;
    return cited.size === 1 ? [...cited][0] : -1;
  });
  return !indexes.includes(-1) && new Set(indexes).size === games.length ? indexes : null;
}

/** Nulo quando a aposta é de um jogo só ou o texto não se separa. */
export function betLegs({ game, market }: { game: string; market: string }): BetLegs | null {
  const label = MULTI.exec(game.trim());
  const dot = market.indexOf(" · ");
  const games = label ? (dot >= 0 ? gamesOf(market.slice(0, dot)) : null) : gamesOf(game);

  if (games) {
    const text = (label ? market.slice(dot + 3) : market).trim();
    const selections = selectionsOf(text, games.length);
    const order = selections && matchGames(games, selections);
    return {
      count: games.length,
      legs: games.map((name, i) => ({ game: name, market: order ? selections[order.indexOf(i)] : null })),
      shared: order ? null : text || null,
    };
  }
  if (!label) return null;

  // Confronto grudado no palpite: "Roda x Volendam: Resultado Final - Roda".
  const parts = split(market);
  if (parts.length < 2) return null;
  return {
    count: Number(label[1]),
    legs: parts.map((part) => {
      const m = /^(.+?\s(?:x|vs\.?)\s.+?)(?:\s-\s|:\s)(.+)$/i.exec(part);
      return m ? { game: m[1], market: m[2] } : { game: null, market: part };
    }),
    shared: null,
  };
}

/**
 * Mercado de um jogo só, em texto curto. Na combinada com os tipos no fim
 * ("FC Porto / Mais de 1,5 - Resultado final (1X2) / Total de gols do jogo") cada
 * palpite recebe o tipo dele antes, e só se todos virarem mercado conhecido: em
 * "Mais de 3.5 - Total de gols / Brasil último a marcar" o fim é outro palpite.
 */
export function singleGameMarket(market: string, sport: string | null): string {
  const text = withoutDefaults(market, sport);
  const total = split(text).length;
  const selections = total >= 3 && total % 2 === 1 ? selectionsOf(text, (total + 1) / 2) : null;
  const short = selections?.map((selection) => shortMarket(selection, sport));
  return short?.every((part, i) => part !== selections?.[i]) ? short.join(" / ") : shortMarket(text, sport);
}

/** Seleções da tip ou da aposta, cada uma com o jogo dela, em texto curto. Nulo na de um jogo só. */
export function shortLegs({ game, market, sport }: { game: string | null; market: string | null; sport: string | null }): BetLegs | null {
  const legs = game ? betLegs({ game, market: withoutDefaults(market ?? "", sport) }) : null;
  return legs && { ...legs, legs: legs.legs.map((leg) => ({ ...leg, market: leg.market && shortMarket(leg.market, sport) })) };
}

type MarketOf = { game: string; market: string; sport?: string | null };

/** Os palpites da aposta em texto curto, um por item. */
export function marketItems({ game, market, sport = null }: MarketOf): string[] {
  const legs = shortLegs({ game, market, sport });
  if (!legs) return split(singleGameMarket(market, sport));
  const picks = legs.legs.flatMap((leg) => leg.market ?? []);
  return picks.length ? picks : [legs.shared ?? market];
}

/** Os palpites numa linha só. Na múltipla, junta: "Como vence + Genoa marca". */
export function marketText(bet: MarketOf): string {
  const { game, market, sport = null } = bet;
  return shortLegs({ game, market, sport }) ? marketItems(bet).join(" + ") : singleGameMarket(market, sport);
}
