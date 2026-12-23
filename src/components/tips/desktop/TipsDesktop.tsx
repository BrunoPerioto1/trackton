import { useState, type ReactNode } from "react";
import { CheckCircle, PaperPlaneTilt } from "@phosphor-icons/react";
import { DeskError, DeskState } from "@/components/desktop/kit";
import { DeskModal } from "@/components/desktop/modal";
import { DeskTabs } from "@/components/desktop/tabs";
import { DK_CARD } from "@/components/desktop/styles";
import { tipPanelKey } from "@/lib/tip-accounts";
import { useWide } from "@/lib/desk-media";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TipItem, TipStatus, TipsSummary } from "@/api/routes/get-tips";
import { TipList, type TipListProps } from "./TipList";
import { TipPanel, TipSelectionPanel, type TipPanelActions } from "./TipPanel";
import { TipsBulkBar } from "./TipsBulkBar";
import { TipListSkeleton, TipPanelSkeleton } from "./TipsDesktopSkeleton";
import type { TipBlock } from "./tip-blocks";

export function TipsDesktop({
  tab,
  onTabChange,
  summary,
  tips,
  blocks,
  now,
  isPending,
  isError,
  onRetry,
  empty,
  checkedTips,
  checkedIds,
  onToggle,
  onToggleBlock,
  onAnchor,
  onClear,
  onBatchPlanilhar,
  onBatch,
  blockAction,
  ...actions
}: {
  tab: TipStatus;
  onTabChange: (tab: TipStatus) => void;
  summary: TipsSummary | null;
  /** Na ordem em que aparecem. */
  tips: TipItem[];
  blocks: TipBlock[];
  now: Date;
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
  empty: { title: string; description: string };
  checkedTips: TipItem[];
  checkedIds: Set<number>;
  onToggle?: (id: number, shiftKey: boolean) => void;
  onToggleBlock: (tips: TipItem[]) => void;
  /** Linha aberta: vira o começo do próximo shift+clique. */
  onAnchor: (id: number) => void;
  onClear: () => void;
  /** `reviewed`: o painel já mostrou a lista, não precisa de outra janela. */
  onBatchPlanilhar: (reviewed: boolean) => void;
  onBatch: (action: "dismiss" | "undismiss") => void;
  blockAction: (block: TipBlock) => ReactNode;
} & TipPanelActions) {
  const wide = useWide();
  const [openId, setOpenId] = useState<number | null>(null);
  // Guarda o id, não a tip: a lista é refeita depois de planilhar ou descartar.
  const opened = tips.find((t) => t.id === openId) ?? null;
  const panelTip = opened ?? (wide ? tips[0] ?? null : null);

  const listProps: TipListProps = {
    blocks,
    now,
    openId: panelTip?.id ?? null,
    onOpen: (tip) => {
      setOpenId(tip.id);
      onAnchor(tip.id);
    },
    checkedIds,
    onToggle,
    onToggleBlock,
    blockAction,
  };
  const failed = isError && tips.length === 0;
  const isEmpty = !isPending && !failed && tips.length === 0;
  const stake = checkedTips.reduce((sum, t) => sum + (t.recommendedStake ?? 0), 0);

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <section className={cn(DK_CARD, "min-w-0", checkedTips.length > 0 && "pb-2")} aria-label="Fila de tips">
        <DeskTabs
          label="Situação"
          value={tab}
          onChange={onTabChange}
          tabs={[
            { value: "pending", label: "Pendentes", count: summary?.pending },
            { value: "planilhada", label: "Planilhadas", count: summary?.planilhadas },
            { value: "caiu", label: "Caíram", count: summary?.caidas },
          ]}
          trailing={
            summary && summary.pendingStake > 0 ? (
              <span className="truncate text-[12px] tabular-nums text-ink3">{formatMoney(summary.pendingStake, { cents: false })} em stake</span>
            ) : undefined
          }
        />
        {isPending && <TipListSkeleton />}
        {failed && <DeskError bare onRetry={onRetry} />}
        {isEmpty && (
          <DeskState bare icon={tab === "pending" ? <CheckCircle size={22} /> : <PaperPlaneTilt size={22} />} title={empty.title} description={empty.description} />
        )}
        {!isPending && <TipList {...listProps} />}
        {onToggle && (
          <TipsBulkBar
            count={checkedTips.length}
            stakeTotal={stake}
            variant={tab === "pending" ? "pending" : "caiu"}
            onPlanilhar={() => onBatchPlanilhar(wide)}
            onDismiss={() => onBatch("dismiss")}
            onUndismiss={() => onBatch("undismiss")}
            onClear={onClear}
          />
        )}
      </section>

      {wide && !failed && !isEmpty && (
        <aside className={cn(DK_CARD, "sticky top-6 max-h-[calc(100dvh-48px)] min-w-0 overflow-y-auto")} aria-label="Detalhe">
          {checkedTips.length > 0 ? (
            <TipSelectionPanel tips={checkedTips} />
          ) : panelTip && !isPending ? (
            <TipPanel key={tipPanelKey(panelTip)} tip={panelTip} now={now} {...actions} />
          ) : (
            <TipPanelSkeleton />
          )}
        </aside>
      )}

      {!wide && opened && checkedTips.length === 0 && (
        <DeskModal open onClose={() => setOpenId(null)} title="Tip" className="max-w-[360px]">
          <TipPanel key={tipPanelKey(opened)} tip={opened} now={now} {...actions} />
        </DeskModal>
      )}
    </div>
  );
}
