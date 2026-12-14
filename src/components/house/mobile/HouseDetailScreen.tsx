import { createPortal } from "react-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDownLeft, ArrowSquareOut, ArrowUpRight, DotsThree, DownloadSimple, SlidersHorizontal, UploadSimple, WarningCircle } from "@phosphor-icons/react";
import { HouseBalanceDto } from "@/api/routes/get-houses";
import { getTransactions } from "@/api/routes/get-transaction";
import { MobileStackBar } from "@/components/layout/MobileHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { usePerformanceColor } from "@/hooks/use-performance-color";
import { formatInt, formatMoney, formatPercent, formatTime, houseDisplayName } from "@/lib/format";
import { houseMoney } from "@/lib/house-groups";
import { cn } from "@/lib/utils";
import { TransactionActions } from "../TransactionActions";
import { HouseAccountsSection } from "../HouseAccountsSection";

const TYPE_META: Record<string, { label: string; icon: typeof ArrowDownLeft }> = {
  DEPOSIT: { label: "Depósito", icon: ArrowDownLeft },
  WITHDRAWAL: { label: "Saque", icon: ArrowUpRight },
  ADJUSTMENT: { label: "Ajuste", icon: SlidersHorizontal },
};

function dayLabel(iso: string) {
  const date = new Date(iso);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return "Hoje";
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Ontem";
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "long" });
}

interface HouseDetailScreenProps {
  house: HouseBalanceDto;
  onBack: () => void;
  /** Depositar e Sacar já abrem a folha com o tipo escolhido. */
  onNewTransaction: (house: HouseBalanceDto, type?: "DEPOSIT" | "WITHDRAWAL") => void;
  /** ⋯ do topo: ver apostas, abrir o site e o resto. */
  onMore: (house: HouseBalanceDto) => void;
}

/**
 * A tela da casa é o dinheiro dela: saldo, lucro e ROI, Depositar e Sacar à
 * vista, e as movimentações numa lista só (histórico e movimentações eram a
 * mesma coisa), com Entrou e Saiu no topo.
 */
export function HouseDetailScreen({ house, onBack, onNewTransaction, onMore }: HouseDetailScreenProps) {
  const color = usePerformanceColor();
  const qc = useQueryClient();
  const { data: transactions = [], isPending, isError } = useQuery({
    queryKey: ["transactions", "house", house.houseId],
    queryFn: () => getTransactions({ houseId: house.houseId }).then((t) => t ?? []),
  });

  const profit = Number(house.totalBetProfit);
  const roi = Number(house.roi ?? 0);
  const totalBets = Number(house.totalBets);
  const pending = Number(house.pendingBets);
  const real = Number(house.realHouseBalance);
  const money = houseMoney(house);

  const entrou = transactions.filter((t) => Number(t.value) > 0).reduce((sum, t) => sum + Number(t.value), 0);
  const saiu = transactions.filter((t) => Number(t.value) < 0).reduce((sum, t) => sum + Number(t.value), 0);

  // Saldo depois de cada movimentação = soma corrida das movimentações (sem o
  // lucro das apostas), da mais antiga pra mais recente, exibida ao contrário.
  const ascending = [...transactions].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  let running = 0;
  const descending = ascending
    .map((t) => {
      running += Number(t.value);
      return { ...t, runningBalance: running };
    })
    .reverse();
  const groups: { day: string; items: typeof descending }[] = [];
  for (const t of descending) {
    const label = dayLabel(t.createdAt);
    const last = groups[groups.length - 1];
    if (last && last.day === label) last.items.push(t);
    else groups.push({ day: label, items: [t] });
  }

  const actionBtn = "press flex h-14 items-center justify-center gap-2.5 rounded-2xl bg-foreground/[0.07] text-[17px] font-semibold";

  // Portal pro body: overlay de tela cheia, fora do space-y da lista.
  return createPortal(
    <div className="animate-screen-in fixed inset-0 z-50 isolate flex flex-col overscroll-contain bg-background" style={{ backgroundColor: "var(--color-bg)" }}>
      <MobileStackBar
        className="pt-[calc(16px+env(safe-area-inset-top))]"
        title={houseDisplayName(house.houseName)}
        subtitle={`${formatInt(totalBets)} ${totalBets === 1 ? "aposta" : "apostas"} · ${formatInt(pending)} ${pending === 1 ? "aberta" : "abertas"}`}
        back={onBack}
        action={
          <button type="button" onClick={() => onMore(house)} aria-label="Mais ações da casa" className="flex h-11 w-11 items-center justify-center text-zinc-300">
            <DotsThree size={26} weight="bold" />
          </button>
        }
      />

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-8">
        <p className="pt-2 text-[15px] text-zinc-400">Saldo</p>
        <p className="mt-1 text-[44px] font-bold leading-none tracking-tight tabular-nums">{formatMoney(money.available)}</p>
        {real < 0 && (
          <p className="mt-2 flex items-center gap-1.5 text-[15px] text-danger">
            <WarningCircle size={16} /> {formatMoney(real)} a conferir
          </p>
        )}

        <div className="mt-5 grid grid-cols-3 gap-3">
          {[
            ["Lucro", formatMoney(profit, { signed: true }), color(profit)],
            ["Apostado", formatMoney(Number(house.totalStake), { cents: false }), undefined],
            ["ROI", formatPercent(roi, { signed: true }), color(roi)],
          ].map(([label, value, c]) => (
            <div key={label} className="min-w-0">
              <p className="text-sm text-zinc-500">{label}</p>
              <p className="mt-0.5 truncate text-base font-semibold tabular-nums min-[390px]:text-lg" style={c ? { color: c } : undefined}>
                {value}
              </p>
            </div>
          ))}
        </div>

        <div className={cn("mt-5 grid gap-3", house.websiteUrl ? "grid-cols-[1fr_1fr_auto]" : "grid-cols-2")}>
          <button type="button" className={actionBtn} onClick={() => onNewTransaction(house, "DEPOSIT")}>
            <DownloadSimple size={20} /> Depositar
          </button>
          <button type="button" className={actionBtn} onClick={() => onNewTransaction(house, "WITHDRAWAL")}>
            <UploadSimple size={20} /> Sacar
          </button>
          {house.websiteUrl && (
            <a
              href={house.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Abrir site da ${houseDisplayName(house.houseName)}`}
              className={cn(actionBtn, "w-16")}
            >
              <ArrowSquareOut size={22} />
            </a>
          )}
        </div>

        <HouseAccountsSection houseId={house.houseId} className="mt-8" />

        <h2 className="mt-8 text-lg font-semibold">Movimentações</h2>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-foreground/[0.045] px-5 py-4">
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-zinc-500">Entrou</p>
            <p className="mt-1 text-[22px] font-semibold tabular-nums" style={{ color: entrou ? color(1) : undefined }}>
              {formatMoney(entrou, { signed: entrou > 0 })}
            </p>
          </div>
          <div className="rounded-2xl bg-foreground/[0.045] px-5 py-4">
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-zinc-500">Saiu</p>
            <p className="mt-1 text-[22px] font-semibold tabular-nums text-zinc-300">{formatMoney(Math.abs(saiu))}</p>
          </div>
        </div>

        {isPending ? (
          <div className="mt-5 space-y-3">
            {[0, 1].map((i) => (
              <Skeleton key={i} className="h-[76px] w-full rounded-2xl" delay={i * 60} />
            ))}
          </div>
        ) : isError ? (
          <p className="mt-5 text-[15px] text-danger">Não foi possível carregar as movimentações.</p>
        ) : groups.length === 0 ? (
          <p className="mt-6 text-center text-[15px] text-zinc-500">Depósitos e saques desta casa aparecem aqui.</p>
        ) : (
          groups.map((g) => (
            <section key={g.day} className="mt-5">
              <h3 className="mb-2.5 text-sm font-medium uppercase tracking-[0.08em] text-zinc-500">{g.day}</h3>
              <div className="space-y-2">
                {g.items.map((t) => {
                  const meta = TYPE_META[t.transactionType] ?? { label: t.transactionType, icon: SlidersHorizontal };
                  const Icon = meta.icon;
                  const value = Number(t.value);
                  return (
                    <div key={t.id} className="flex items-center gap-3.5 rounded-2xl bg-card py-3.5 pl-4 pr-1">
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                        style={value > 0 ? { color: color(1), background: `color-mix(in srgb, ${color(1)} 14%, transparent)` } : { background: "rgb(var(--rgb-text) / 0.07)" }}
                      >
                        <Icon size={18} className={value > 0 ? undefined : "text-zinc-300"} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[17px]">{meta.label}</span>
                        <span className="block text-sm text-zinc-500 tabular-nums">
                          {[formatTime(t.createdAt), t.description !== meta.label ? t.description : null].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                      <span className="shrink-0 text-right tabular-nums">
                        <span className="block text-[17px] font-semibold" style={{ color: value > 0 ? color(1) : undefined }}>
                          {formatMoney(value, { signed: true })}
                        </span>
                        <span className="block text-[13px] text-zinc-500">saldo {formatMoney(t.runningBalance)}</span>
                      </span>
                      <TransactionActions tx={t} onChanged={() => {
                          void qc.invalidateQueries({ queryKey: ["transactions"] });
                          void qc.invalidateQueries({ queryKey: ["houses"] });
                        }} />
                    </div>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </div>
    </div>,
    document.body,
  );
}
