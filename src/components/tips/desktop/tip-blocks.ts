// Blocos da fila no desktop. "Começa antes" parte o que ainda não começou em
// próxima hora / mais tarde hoje / amanhã em diante; por envio, um bloco por dia.
import { isToday, isYesterday, format } from "date-fns";
import type { TipItem } from "@/api/routes/get-tips";
import type { TipGroup, TipGroupId } from "@/lib/tip-schedule";

export interface TipBlock {
  key: string;
  label: string;
  soon?: boolean;
  /** Bloco das que já começaram: ganha o "Marcar como caiu". */
  started?: boolean;
  tips: TipItem[];
}

export function blocksByStart(groups: TipGroup<TipItem>[], now: Date): TipBlock[] {
  return groups.flatMap((group): TipBlock[] => {
    if (group.id !== ("upcoming" satisfies TipGroupId)) {
      return [{ key: group.id, label: group.label, started: group.id === "started", tips: group.tips }];
    }
    const start = (t: TipItem) => new Date(t.eventStartAt!);
    const soon = group.tips.filter((t) => start(t).getTime() - now.getTime() <= 60 * 60_000);
    const rest = group.tips.filter((t) => !soon.includes(t));
    const today = rest.filter((t) => isToday(start(t)));
    const later = rest.filter((t) => !isToday(start(t)));
    return [
      { key: "soon", label: "Na próxima hora", soon: true, tips: soon },
      { key: "today", label: "Mais tarde hoje", tips: today },
      { key: "later", label: "Amanhã e depois", tips: later },
    ].filter((b) => b.tips.length > 0);
  });
}

/** A lista já vem do mais novo pro mais antigo: é só quebrar quando o dia muda. */
export function blocksByArrival(tips: TipItem[]): TipBlock[] {
  const blocks: TipBlock[] = [];
  for (const tip of tips) {
    const date = new Date(tip.createdAt);
    const label = isToday(date) ? "Hoje" : isYesterday(date) ? "Ontem" : format(date, "dd/MM");
    const last = blocks[blocks.length - 1];
    if (last?.label === label) last.tips.push(tip);
    else blocks.push({ key: `${label}-${tip.id}`, label, tips: [tip] });
  }
  return blocks;
}
