import { CalendarX } from "@phosphor-icons/react";
import { SelectCheckButton } from "@/components/ui/select-check";
import { usePerformanceColor } from "@/hooks/use-performance-color";
import type { SettlementReviewItem, SettlementSuggestion } from "@/api/routes/get-settlement";
import { aguardandoResultado, motivoCurto, quandoCurto } from "@/lib/settlement-view";
import { lucroSugerido } from "@/lib/settlement-view";
import { formatInt, formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { marketTitle } from "@/lib/market-visual";
import { oddLabel } from "@/components/apostas/desktop/bet-display";
import { rowSubtitle, verdictOf } from "./conferir-display";

// Círculo, texto, valor. A mesma grade no esqueleto.
export const CONFERIR_ROW = "grid grid-cols-[20px_minmax(0,1fr)_auto] items-center gap-x-3 px-6 h-[62px]";

export interface SelectionProps {
  openId: number | null;
  onOpen: (betId: number) => void;
  checked: Set<number>;
  onToggle: (betId: number, shiftKey: boolean) => void;
}

function Row({
  betId,
  openId,
  onOpen,
  checked,
  onToggle,
  title,
  subtitle,
  right,
}: SelectionProps & { betId: number; title: string; subtitle: string; right: React.ReactNode }) {
  const selecting = checked.size > 0;
  const marked = checked.has(betId);
  const activate = (shiftKey: boolean) => (shiftKey || selecting ? onToggle(betId, shiftKey) : onOpen(betId));
  return (
    <li
      data-bet={betId}
      aria-current={(!selecting && openId === betId) || undefined}
      // Shift+clique selecionaria o texto entre os dois cliques.
      onMouseDown={(e) => { if (e.shiftKey) e.preventDefault(); }}
      onClick={(e) => activate(e.shiftKey)}
      className={cn(
        CONFERIR_ROW,
        "group cursor-pointer border-t border-line first:border-t-0",
        marked || (!selecting && openId === betId) ? "bg-soft" : "hover:bg-surface2/60",
      )}
    >
      <span onClick={(e) => e.stopPropagation()} className={cn("flex focus-within:opacity-100", selecting ? "opacity-100" : "opacity-0 group-hover:opacity-100")}>
        <SelectCheckButton checked={marked} onClick={(e) => onToggle(betId, e.shiftKey)} label={`Selecionar ${title}`} />
      </span>
      <button type="button" onClick={(e) => { e.stopPropagation(); activate(e.shiftKey); }} className="min-w-0 text-left">
        <span className="block truncate text-[14px] font-medium">{title}</span>
        <span className="block truncate text-[12px] text-ink3">{subtitle}</span>
      </button>
      <span className="text-right tabular-nums">{right}</span>
    </li>
  );
}

export function SuggestionList({ items, ...selection }: SelectionProps & { items: SettlementSuggestion[] }) {
  const color = usePerformanceColor();
  return (
    <ul>
      {items.map((s) => {
        const verdict = verdictOf(s);
        const profit = lucroSugerido(s);
        return (
          <Row
            key={s.betId}
            {...selection}
            betId={s.betId}
            title={marketTitle(s.market)}
            subtitle={rowSubtitle(s)}
            right={
              <>
                <span className="block text-[14px] font-semibold" style={{ color: verdict.sign ? color(verdict.sign) : undefined }}>
                  {formatMoney(profit, { signed: verdict.sign !== 0 })}
                </span>
                <span className="block text-[12px] text-ink3">{verdict.label.toLowerCase()}</span>
              </>
            }
          />
        );
      })}
    </ul>
  );
}

export function ManualList({ items, ...selection }: SelectionProps & { items: SettlementReviewItem[] }) {
  const sections = [
    { title: "Precisam de você", items: items.filter((b) => !aguardandoResultado(b)), tone: "text-warning" },
    { title: "Esperando resultado", items: items.filter(aguardandoResultado), tone: "text-ink3" },
  ].filter((s) => s.items.length);
  return (
    <>
      {sections.map((section) => (
        <section key={section.title} aria-label={section.title} className="border-t border-line first:border-t-0">
          <h3 className="flex h-10 items-center gap-2 border-b border-line px-6 text-[13px] font-semibold">
            {section.title} <span className={cn("text-[12px] font-normal tabular-nums", section.tone)}>{formatInt(section.items.length)}</span>
          </h3>
          <ul>
            {section.items.map((b) => (
              <Row
                key={b.betId}
                {...selection}
                betId={b.betId}
                title={b.market}
                subtitle={`${b.game} · ${motivoCurto(b)}`}
                right={
                  <>
                    <span className="block text-[13px] text-ink2">
                      {formatMoney(Number(b.stake), { cents: "auto" })} @ {oddLabel(Number(b.odd))}
                    </span>
                    <span className="flex items-center justify-end gap-1 text-[12px] text-ink3">
                      {aguardandoResultado(b) && <CalendarX size={12} />}
                      {quandoCurto(b.eventStartAt)}
                    </span>
                  </>
                }
              />
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
