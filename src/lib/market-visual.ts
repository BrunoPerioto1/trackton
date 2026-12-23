import type { SettlementLeg } from "../api/routes/get-settlement";

// Frases e medidas do desenho da Conferência. Texto e número puros: a API manda
// o que o motor apurou, aqui só se escolhe como contar.

type Count = Extract<NonNullable<SettlementLeg["visual"]>, { kind: "count" }>;
type Score = Extract<NonNullable<SettlementLeg["visual"]>, { kind: "score" }>;

/** [singular, plural]. Unidade fora da lista aparece como veio. */
const UNITS: Record<string, [string, string]> = {
  goals: ["gol", "gols"],
  cards: ["cartão", "cartões"],
  yellowCards: ["cartão amarelo", "cartões amarelos"],
  corners: ["escanteio", "escanteios"],
  shots: ["chute", "chutes"],
  shotsOnTarget: ["chute a gol", "chutes a gol"],
  fouls: ["falta", "faltas"],
  foulsSuffered: ["falta sofrida", "faltas sofridas"],
  offsides: ["impedimento", "impedimentos"],
  saves: ["defesa", "defesas"],
  tackles: ["desarme", "desarmes"],
  goalsAssists: ["gol ou assistência", "gols + assistências"],
  points: ["ponto", "pontos"],
  rebounds: ["rebote", "rebotes"],
  assists: ["assistência", "assistências"],
  threes: ["cesta de 3", "cestas de 3"],
  steals: ["roubo de bola", "roubos de bola"],
  blocks: ["toco", "tocos"],
  sets: ["set", "sets"],
  games: ["game", "games"],
  maps: ["mapa", "mapas"],
  rounds: ["round", "rounds"],
  receptions: ["recepção", "recepções"],
  receivingYards: ["jarda recebida", "jardas recebidas"],
  longestReception: ["jarda na maior recepção", "jardas na maior recepção"],
  rushingAttempts: ["tentativa de corrida", "tentativas de corrida"],
  rushingYards: ["jarda corrida", "jardas corridas"],
  longestRush: ["jarda na maior corrida", "jardas na maior corrida"],
  passingAttempts: ["tentativa de passe", "tentativas de passe"],
  passingCompletions: ["passe completo", "passes completos"],
  passingYards: ["jarda passada", "jardas passadas"],
  longestPass: ["jarda no maior passe", "jardas no maior passe"],
  passingTouchdowns: ["touchdown de passe", "touchdowns de passe"],
  touchdowns: ["touchdown", "touchdowns"],
  fieldGoals: ["field goal", "field goals"],
};

export function unitLabel(unit: string, n: number): string {
  if (unit.includes("+")) return unit.split("+").map((u) => UNITS[u]?.[1] ?? u.trim()).join(" + ");
  const names = UNITS[unit];
  return names ? names[n === 1 ? 0 : 1] : unit;
}

const br = (n: number) => String(n).replace(".", ",");
const isHalf = (line: number) => Math.abs(line % 1) === 0.5;

/** Quantas unidades vêm antes do traço da linha. */
export const beforeLine = (v: Pick<Count, "line" | "operator">) =>
  v.operator === "AT_LEAST" ? v.line - 1 : Math.floor(v.line);

/** Unidades desenhadas: as que saíram e as vazadas (o que faltou, ou a folga no "menos de"). */
export const slotCount = (v: Pick<Count, "line" | "operator" | "value">) =>
  Math.max(v.value, v.operator === "UNDER" ? Math.floor(v.line) : Math.ceil(v.line));

const MAX_UNITS = 20;
const ALWAYS_BAR = /\+|^points$|Yards$|^longest|Attempts$|^passingCompletions$/;
/** Muita coisa pra contar no olho vira barra. */
export const usesBar = (v: Count) => ALWAYS_BAR.test(v.unit) || slotCount(v) > MAX_UNITS || v.value < 0;

/** "precisava de 4", "podia até 3". Linha cheia ou de quarto tem meio-termo: diz a linha. */
function target(v: Count): string {
  if (v.operator === "AT_LEAST") return `precisava de ${v.line}`;
  if (!isHalf(v.line)) return `a linha era ${br(v.line)}`;
  if (v.operator === "OVER") return `precisava de ${Math.ceil(v.line)}`;
  const max = Math.floor(v.line);
  return max === 0 ? "não podia nenhum" : `podia até ${max}`;
}

function countSentence(v: Count): string {
  const amount = `${v.value} ${unitLabel(v.unit, v.value)}`;
  if (v.who) return `${v.who}: ${amount}${v.scope}, ${target(v)}`;
  const verb = /^(goals|cards|yellowCards|corners)$/.test(v.unit) ? (v.value === 1 ? "Saiu" : "Saíram") : v.value === 1 ? "Foi" : "Foram";
  return `${verb} ${amount}${v.reds ? " (vermelho vale 2)" : ""}${v.scope}, ${target(v)}`;
}

function scoreSentence(v: Score, title: string | null): string {
  const { home, away, homeScore: h, awayScore: a } = v;
  if (v.handicap) {
    const { side, line } = v.handicap;
    const x = side === "HOME" ? h + line : h;
    const y = side === "AWAY" ? a + line : a;
    return line === 0 ? (h === a ? "Empatou" : `${h > a ? home : away} venceu${v.scope}`) : `Com o handicap fica ${br(x)} x ${br(y)}`;
  }
  if (title?.startsWith("Ambas marcam")) {
    if (h > 0 && a > 0) return `Os dois marcaram${v.scope}`;
    return h === a ? `Ninguém marcou${v.scope}` : `Só ${h > 0 ? home : away} marcou${v.scope}`;
  }
  if (v.unit !== "goals" && v.unit !== "points" && v.unit !== "sets" && v.unit !== "maps") {
    return `${home} teve ${h}, ${away} teve ${a}${v.scope}`;
  }
  return h === a ? `Empatou em ${h} x ${a}${v.scope}` : `${h > a ? home : away} venceu${v.scope}`;
}

/** O que o jogo teve, em uma frase. `market` só pro "haverá o Nº set". */
export function legSentence(leg: SettlementLeg, market = ""): string {
  const v = leg.visual;
  if (!v) return leg.text;
  if (v.kind === "count") {
    const nth = v.unit === "sets" && /haver[áa] o (\d)º? ?set/i.exec(market)?.[1];
    if (nth) return `${v.value >= Number(nth) ? "Teve" : "Não teve"} o ${nth}º set, e a aposta era ${v.operator === "UNDER" ? "não" : "sim"}`;
    return countSentence(v);
  }
  if (v.kind === "score") return scoreSentence(v, leg.title);
  if (v.kind === "double") {
    // As duas medidas mais altas podem estar abaixo de 10: diz o que faltou em cada uma.
    const missing = topTwo(v.values).filter((m) => m.value < 10).map((m) => `${10 - m.value} ${unitLabel(m.unit, 10 - m.value)}`);
    return missing.length ? `${v.who}: faltou ${missing.join(" e ")}` : `${v.who} chegou a 10 em duas medidas`;
  }
  if (v.kind === "winner") return leg.title?.includes("classifica") ? `${v.who} se classificou` : leg.text;
  return v.rows.map((r) => `${r.label} ${r.homeScore} x ${r.awayScore}`).join(", ");
}

export const topTwo = <T extends { value: number }>(values: readonly T[]): T[] => [...values].sort((a, b) => b.value - a.value).slice(0, 2);

const ORDER: Record<SettlementLeg["outcome"], number> = { LOST: 0, HALF_LOST: 1, UNKNOWN: 2, VOID: 3, HALF_WON: 4, WON: 5 };
/** A seleção que derrubou a aposta vem primeiro. */
export const orderedLegs = (legs: readonly SettlementLeg[]) => [...legs].sort((a, b) => ORDER[a.outcome] - ORDER[b.outcome]);

/** "Haverá o 5º set: Não - Haverá o set" → "Haverá o 5º set: Não". O canal repete o tipo no fim. */
export const marketTitle = (market: string) => market.replace(/^(haver[áa] o \d.*?)\s+-\s+haver[áa] o set$/i, "$1");

/** Tem o que mostrar? Proposta antiga ou mercado sem desenho segue na tabela. */
export const hasVisual = (legs: readonly SettlementLeg[] | null | undefined): legs is SettlementLeg[] =>
  !!legs?.length && (legs.length > 1 || !!legs[0].visual);
