import type { ReactNode } from "react";
import { format, isToday } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Clock } from "@phosphor-icons/react";
import { SelectCheckButton } from "@/components/ui/select-check";
import { pendingAccounts } from "@/lib/tip-accounts";
import { compactStartLabel } from "@/lib/tip-schedule";
import { formatMoney, formatTime, houseDisplayName } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TipItem } from "@/api/routes/get-tips";
import { oddLabel } from "@/components/apostas/desktop/bet-display";
import { shortLegs } from "@/lib/bet-legs";
import { TipLegRows, tipTitle } from "../TipLegs";
import type { TipBlock } from "./tip-blocks";

// Círculo, hora, mercado e jogo, casa, stake, odd. A mesma grade no esqueleto.
export const TIP_COLUMNS = "grid grid-cols-[20px_64px_minmax(0,1fr)_96px_72px_52px] items-center gap-x-3 px-6";

/** Hora do jogo em cima; embaixo quanto falta (âmbar na última hora) ou o dia. */
function When({ tip, now }: { tip: TipItem; now: Date }) {
  if (!tip.eventStartAt) {
    return (
      <span className="min-w-0">
        <span className="block text-[14px] tabular-nums text-ink3">—</span>
        <span className="block truncate text-[12px] text-ink3">sem hora</span>
      </span>
    );
  }
  const date = new Date(tip.eventStartAt);
  const minutes = (date.getTime() - now.getTime()) / 60_000;
  const relative = compactStartLabel(tip.eventStartAt, now);
  const below = isToday(date) && relative ? relative : format(date, "EEEEEE, d", { locale: ptBR });
  return (
    <span className="min-w-0 tabular-nums">
      <span className="block text-[14px]">{formatTime(date)}</span>
      <span className={cn("block truncate text-[12px]", minutes > 0 && minutes <= 60 ? "text-warning" : "text-ink3")}>{below}</span>
    </span>
  );
}

export interface TipListProps {
  blocks: TipBlock[];
  now: Date;
  openId: number | null;
  onOpen: (tip: TipItem) => void;
  checkedIds: Set<number>;
  /** Sem ele (aba Planilhadas) não há seleção. */
  onToggle?: (id: number, shiftKey: boolean) => void;
  onToggleBlock: (tips: TipItem[]) => void;
  /** Ação do bloco inteiro, no cabeçalho (marcar as começadas como caiu). */
  blockAction: (block: TipBlock) => ReactNode;
}

export function TipList({ blocks, now, openId, onOpen, checkedIds, onToggle, onToggleBlock, blockAction }: TipListProps) {
  const selecting = checkedIds.size > 0;
  return (
    <>
      {blocks.map((block) => {
        const marked = block.tips.filter((t) => checkedIds.has(t.id)).length;
        return (
          <section key={block.key} aria-label={block.label} className="border-t border-line first:border-t-0">
            <div className="group flex h-11 items-center gap-2 border-b border-line px-6">
              {onToggle && (
                <span className={cn("mr-1", selecting ? "flex" : "hidden group-hover:flex group-focus-within:flex")}>
                  <SelectCheckButton
                    checked={marked === block.tips.length}
                    indeterminate={marked > 0 && marked < block.tips.length}
                    onClick={() => onToggleBlock(block.tips)}
                    label={`Selecionar todas de ${block.label}`}
                  />
                </span>
              )}
              {block.soon && <Clock size={14} className="text-warning" aria-hidden="true" />}
              <h3 className="text-[13px] font-semibold">{block.label}</h3>
              <span className="text-[12px] tabular-nums text-ink3">{block.tips.length}</span>
              <span className="ml-auto">{blockAction(block)}</span>
            </div>
            {block.tips.map((tip) => {
              const checked = checkedIds.has(tip.id);
              const missing = pendingAccounts(tip);
              const multi = shortLegs(tip) !== null;
              const missingNote = missing.length > 0 && `Falta ${missing.map((a) => a.name).join(", ")}`;
              const active = checked || (!selecting && openId === tip.id);
              const activate = (shiftKey: boolean) => {
                if (onToggle && (shiftKey || selecting)) onToggle(tip.id, shiftKey);
                else onOpen(tip);
              };
              return (
                <div
                  key={tip.id}
                  className={cn(TIP_COLUMNS, "group min-h-14 cursor-pointer py-2 border-t border-line first-of-type:border-t-0", active ? "bg-soft" : "hover:bg-surface2/60")}
                  // Shift+clique selecionaria o texto entre os dois cliques.
                  onMouseDown={(e) => { if (e.shiftKey) e.preventDefault(); }}
                  onClick={(e) => activate(e.shiftKey)}
                >
                  <span onClick={(e) => e.stopPropagation()} className={cn("flex focus-within:opacity-100", selecting ? "opacity-100" : "opacity-0 group-hover:opacity-100")}>
                    {onToggle && (
                      <SelectCheckButton checked={checked} onClick={(e) => onToggle(tip.id, e.shiftKey)} label={`Selecionar ${tipTitle(tip)}`} />
                    )}
                  </span>
                  <When tip={tip} now={now} />
                  <button type="button" onClick={(e) => { e.stopPropagation(); activate(e.shiftKey); }} className="min-w-0 text-left">
                    {multi ? (
                      <>
                        <TipLegRows tip={tip} />
                        {missingNote && <span className="block truncate text-[12px] text-warning">{missingNote}</span>}
                      </>
                    ) : (
                      <>
                        <span className="block truncate text-[14px] font-medium">{tip.market ?? tip.game ?? "Jogo não identificado"}</span>
                        <span className="block truncate text-[12px] text-ink3">
                          {missingNote && <span className="text-warning">{missingNote} · </span>}
                          {tip.game ?? "Jogo não identificado"}
                        </span>
                      </>
                    )}
                  </button>
                  <span className="truncate text-[13px] text-ink2">{tip.house ? houseDisplayName(tip.house) : "—"}</span>
                  <span className="truncate text-right text-[13px] tabular-nums text-ink2">
                    {tip.recommendedStake !== null ? formatMoney(tip.recommendedStake, { cents: "auto" }) : "—"}
                  </span>
                  <span className="text-right text-[16px] font-semibold tabular-nums">{tip.odd != null ? oddLabel(tip.odd) : "—"}</span>
                </div>
              );
            })}
          </section>
        );
      })}
    </>
  );
}
