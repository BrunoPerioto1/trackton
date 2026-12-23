// Origem da aposta, subconjunto do BET_ORIGINS do back. Print vale no geral
// (lido no site ou mandado pro bot); manual é a digitada no site. Apostas
// antigas do site, anteriores ao `fromImage`, contam como digitadas.
export const ORIGIN_OPTIONS = [
  { value: "print", label: "Print" },
  { value: "manual", label: "Manual" },
] as const;

/** "Entrou por" no detalhe. A tip vence a forma, como no filtro da API. */
export function entryLabel(bet: { tipId?: number | null; source?: string | null; sourceType?: string | null }): string | null {
  if (bet.tipId != null) return "Tip do Telegram";
  if (bet.sourceType === "image") return "Print";
  if (bet.sourceType === "audio") return "Áudio no bot";
  if (bet.source === "telegram") return "Mensagem no bot";
  return bet.source === "app" ? "Digitada no site" : null;
}

export type BetOrigin = (typeof ORIGIN_OPTIONS)[number]["value"];

export const ORIGIN_LABEL: Record<string, string> = Object.fromEntries(ORIGIN_OPTIONS.map((o) => [o.value, o.label]));
