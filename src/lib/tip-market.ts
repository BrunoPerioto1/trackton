// Mercado da tip em texto curto, só pra exibição: "Kocaelispor - Resultado final
// (1X2)" vira "Kocaelispor vence". O texto salvo e a liquidação não passam por
// aqui. O que não casa com uma regra fica como veio.

// "Total de gols do jogo - 1º tempo", "Total de gols 1º tempo", "Total de gols 1ºT".
const PERIOD = /(?: -)? ([1-4]º(?: (?:tempo|quarto|set|mapa|período)|T))$/i;
const LINE = /^(?:(.+) )?(?:mais|menos|acima|abaixo) de \d+(?:[.,]\d+)?$/i;
const AT_LEAST = /^.+ \d+\+$/;

/** Nome do mercado de contagem -> como ele entra depois do número. */
const UNITS: Record<string, string> = {
  "arremessos de 3 pontos convertidos": "cestas de 3",
  "cestas de 3 pontos": "cestas de 3",
  "cestas de 3": "cestas de 3",
  "3pt conseguidos": "cestas de 3",
  "roubadas de bola": "roubos de bola",
  "roubos de bola": "roubos de bola",
  "jardas de recepção": "jardas recebidas",
  "jardas recebidas": "jardas recebidas",
  "jardas por corridas": "jardas corridas",
  "jardas corridas": "jardas corridas",
  "finalizações no gol": "chutes a gol",
};
const SAME_NAME =
  /^(?:gols|escanteios|cartões|pontos|rebotes|assistências|bloqueios|sets|games|rounds|recepções|touchdowns|passes completos|jardas passadas|tentativas de corrida|chutes|chutes a gol)$/;
const SHORT: Record<string, string> = { pontos: "pts", rebotes: "reb", assistências: "ast" };

function unitOf(label: string): string | null {
  const name = label.toLowerCase().replace(/^total de /, "").replace(/ do (?:jogo|time)$/, "");
  if (UNITS[name]) return UNITS[name];
  if (SAME_NAME.test(name)) return name;
  // "Pontos, rebotes e assistências" e "assistências + rebotes": sempre na mesma ordem.
  const parts = name.split(/ \+ |, | e /);
  if (parts.length < 2 || parts.some((part) => !SHORT[part])) return null;
  return Object.keys(SHORT).filter((key) => parts.includes(key)).map((key) => SHORT[key]).join(" + ");
}

// Só o nome do time: frase, lista, placar ou linha no meio não ganha "vence".
const isTeam = (pick: string) =>
  pick.length > 2 && !/[,:/+]|\d+ ?x ?\d+|\b(?:venc\w*|ganha\w*|ou|e|mais|menos|sim|não|empate|anula|marca[mr]?|para|jogos?|tempos?)\b/i.test(pick);
function winner(pick: string): string | null {
  if (/^empate$/i.test(pick)) return "Empate";
  const team = pick.replace(/ vence$/i, "");
  return isTeam(team) ? `${team} vence` : null;
}

function shortPick(pick: string, label: string, football: boolean): string | null {
  const name = label.toLowerCase();
  const unit = unitOf(label);
  if (unit) {
    const line = LINE.exec(pick);
    // "do time" sem o time no palpite: tirar o tipo esconderia de quem é.
    if (line && !line[1] && / do time$/.test(name)) return null;
    if (line || AT_LEAST.test(pick)) return `${pick} ${unit}`;
    return LINE.test(pick.slice(0, -unit.length - 1)) && pick.toLowerCase().endsWith(` ${unit}`) ? pick : null;
  }
  if (name === "ambas marcam") return /^sim$/i.test(pick) ? "Ambas marcam" : /^não$/i.test(pick) ? "Ambas não marcam" : null;
  if (name === "chance dupla" || name === "dupla chance") return / ou /i.test(pick) ? pick : null;
  if (name === "total exato de sets") return /^exatamente \d sets?$/i.test(pick) ? pick : null;
  if (name === "haverá o set") {
    const set = /^haverá (o \dº set): (sim|não)$/i.exec(pick);
    return set && `${/^sim$/i.test(set[2]) ? "Haverá" : "Não haverá"} ${set[1]}`;
  }
  // Só no futebol: no hóquei o 1X2 vale o tempo normal e o tipo precisa aparecer.
  if (!football) return null;
  if (/^(?:resultado final(?: \(1x2\))?|vencedor do encontro)$/.test(name)) return winner(pick);
  if (name === "resultado e total de gols") {
    const both = /^(.+) e ((?:mais|menos) de \d+(?:[.,]\d+)?)$/i.exec(pick);
    const team = both && winner(both[1]);
    return team && `${team} e ${both[2]} gols`;
  }
  return null;
}

/** Aviso que só repete o padrão do esporte. No hóquei e nas lutas ele muda a aposta e fica. */
export function withoutDefaults(market: string, sport: string | null): string {
  const name = sport ?? "";
  const basketball = /^basquete/i.test(name);
  let text = market;
  if (basketball || /^futebol americano/i.test(name)) text = text.replace(/\s*\((?:c\/|com|incl\.|incluindo) prorrog(?:\.|ação)\)/gi, "");
  if (basketball || /^(?:vôlei|tênis|e-?sports|dota|counter|valorant)/i.test(name)) text = text.replace(/\s*\(sem empate\)/gi, "");
  return text;
}

function shortSelection(text: string, football: boolean): string {
  // Dupla negação: "X não sofre gol: Não - Não sofre gol" é "X sofre gol".
  const clean = /^([^/:]+?) não sofre gols?: (sim|não)(?: - não sofre gols?)?( - [1-4]º tempo)?$/i.exec(text);
  if (clean) return `${clean[1]} ${/^sim$/i.test(clean[2]) ? "não sofre" : "sofre"} gol${clean[3] ?? ""}`;

  const period = PERIOD.exec(text);
  const parts = (period ? text.slice(0, period.index) : text).split(" - ");
  if (parts.length !== 2) return text;
  const short = shortPick(parts[0], parts[1], football);
  return short ? short + (period ? ` - ${period[1].replace(/ºT$/i, "º tempo")}` : "") : text;
}

/** Uma seleção, ou várias do mesmo jogo quando cada uma traz o seu tipo. */
export function shortMarket(market: string, sport: string | null): string {
  const football = /^futebol$/i.test(sport ?? "");
  const parts = withoutDefaults(market, sport).split(" / ");
  if (parts.length > 1 && parts.some((part) => !part.includes(" - "))) return parts.join(" / ");
  return parts.map((part) => shortSelection(part, football)).join(" / ");
}
