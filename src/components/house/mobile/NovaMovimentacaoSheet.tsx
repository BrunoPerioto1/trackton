import { useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, SlidersHorizontal } from "@phosphor-icons/react";
import { CalendarBlank } from "@phosphor-icons/react";
import { BottomSheet } from "@/components/apostas/BottomSheet";
import { SheetButton } from "@/components/ui/sheet-parts";
import { cn } from "@/lib/utils";
import { HouseBalanceDto } from "@/api/routes/get-houses";
import { createTransaction, getTransactionTypes, type TransactionTypeDto } from "@/api/routes/get-transaction";
import { centsToDisplay, formatMoney, formatTime, houseDisplayName } from "@/lib/format";

const TYPE_META: Record<string, { label: string; icon: typeof ArrowDownLeft; submitLabel: string }> = {
  DEPOSIT: { label: "Depósito", icon: ArrowDownLeft, submitLabel: "Adicionar depósito" },
  WITHDRAWAL: { label: "Saque", icon: ArrowUpRight, submitLabel: "Registrar saque" },
  ADJUSTMENT: { label: "Saldo real", icon: SlidersHorizontal, submitLabel: "Ajustar saldo" },
};

const QUICK_AMOUNTS = [50, 100, 500];

interface NovaMovimentacaoSheetProps {
  house: HouseBalanceDto | null;
  /** Depositar e Sacar do detalhe já abrem com o tipo escolhido. */
  initialType?: "DEPOSIT" | "WITHDRAWAL";
  onClose: () => void;
  onSuccess: () => void;
}

export function NovaMovimentacaoSheet({ house, initialType, onClose, onSuccess }: NovaMovimentacaoSheetProps) {
  const [types, setTypes] = useState<TransactionTypeDto[]>([]);
  const [typeId, setTypeId] = useState<number | null>(null);
  const [cents, setCents] = useState(0);
  const [typed, setTyped] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!house) return;
    setCents(0);
    setTyped(false);
    getTransactionTypes()
      .then((txTypes) => {
        // Ordem fixa: a API devolve ADJUSTMENT primeiro e o modal abria com
        // "Saldo real" marcado. Deposito e o caso comum, entao vem na frente.
        const ORDER = ["DEPOSIT", "WITHDRAWAL", "ADJUSTMENT"];
        const sorted = [...txTypes].sort((a, b) => ORDER.indexOf(a.name) - ORDER.indexOf(b.name));
        setTypes(sorted);
        setTypeId((sorted.find((t) => t.name === initialType) ?? sorted[0])?.id ?? null);
      })
      .catch(() => undefined);
  }, [house, initialType]);

  if (!house) return null;

  const selectedType = types.find((t) => t.id === typeId);
  const meta = selectedType ? TYPE_META[selectedType.name] : undefined;
  const numericValue = cents / 100;
  // `houseBalance` vem clampado em zero pelo backend; casa no vermelho
  // projetaria o saldo errado depois do depósito.
  const balance = Number(house.realHouseBalance);
  const projectedBalance = selectedType?.name === "WITHDRAWAL" ? balance - numericValue : balance + numericValue;
  // A casa mostra o saldo ja' sem o stake das apostas em aberto; aqui a
  // pendente ainda conta (lucro null). "Saldo real" e "Tudo" usam o disponivel.
  const openStake = Number(house.openStake ?? 0);
  const available = balance - openStake;
  // "Saldo real": o valor digitado e' o saldo que a casa mostra; grava so' a
  // diferenca como ajuste. Fecha casa no vermelho por deposito nunca lancado.
  const isAdjust = selectedType?.name === "ADJUSTMENT";
  const diff = Math.round(cents - available * 100) / 100;
  const valid = isAdjust ? typed && diff !== 0 : numericValue > 0;

  const addAmount = (amount: number) => {
    setTyped(true);
    setCents((c) => c + amount * 100);
  };

  const useFullBalance = () => {
    setTyped(true);
    setCents(Math.round(Math.max(available, 0) * 100));
  };

  const handleSubmit = async () => {
    if (!typeId || !valid) return;
    setLoading(true);
    try {
      await createTransaction({ houseId: house.houseId, transactionTypeId: typeId, value: isAdjust ? diff : numericValue });
      onSuccess();
    } finally {
      setLoading(false);
    }
  };

  // Só dois tipos à vista; o ajuste pro saldo real (fechar casa no vermelho)
  // fica num link embaixo, porque é raro.
  const twoTypes = types.filter((t) => t.name !== "ADJUSTMENT");
  const adjustType = types.find((t) => t.name === "ADJUSTMENT");
  const isWithdrawal = selectedType?.name === "WITHDRAWAL";
  const submitText = !meta
    ? "Confirmar"
    : isAdjust
      ? meta.submitLabel
      : `${isWithdrawal ? "Registrar saque" : "Adicionar depósito"}${numericValue > 0 ? ` de ${formatMoney(numericValue)}` : ""}`;

  return (
    <BottomSheet
      nested
      open={!!house}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      title="Nova movimentação"
      subtitle={`${houseDisplayName(house.houseName)} · saldo ${formatMoney(Math.max(0, available))}`}
      footer={
        <SheetButton disabled={!valid || loading} loading={loading} onClick={handleSubmit}>
          {loading ? "Enviando…" : submitText}
        </SheetButton>
      }
    >
      <div className="space-y-4 pb-3">
        {!isAdjust && (
          <div role="radiogroup" aria-label="Tipo de movimentação" className="grid grid-cols-2 gap-1 rounded-2xl bg-foreground/[0.06] p-1">
            {twoTypes.map((t) => {
              const m = TYPE_META[t.name] ?? { label: t.name, icon: SlidersHorizontal };
              const Icon = m.icon;
              const active = t.id === typeId;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setTypeId(t.id)}
                  className={cn(
                    "press flex h-12 items-center justify-center gap-2 rounded-xl text-[17px] font-medium",
                    active ? "bg-foreground/[0.1] text-foreground" : "text-zinc-400",
                  )}
                >
                  <Icon size={18} className={active && t.name === "DEPOSIT" ? "text-success" : undefined} /> {m.label}
                </button>
              );
            })}
          </div>
        )}
        {isAdjust && (
          <button type="button" onClick={() => setTypeId(twoTypes[0]?.id ?? null)} className="text-[15px] font-medium text-accent-text">
            ‹ Voltar para depósito e saque
          </button>
        )}

        <label className="flex h-[76px] items-center gap-3 rounded-2xl border border-accent bg-foreground/[0.04] px-5">
          <span className="text-2xl text-zinc-500">R$</span>
          <input
            inputMode="numeric"
            placeholder="0,00"
            aria-label={isAdjust ? "Saldo na casa" : "Valor"}
            value={typed ? centsToDisplay(cents) : ""}
            onChange={(e) => {
              setTyped(e.target.value !== "");
              setCents(Number(e.target.value.replace(/\D/g, "")) || 0);
            }}
            className="min-w-0 flex-1 bg-transparent text-[34px] font-bold tabular-nums outline-none placeholder:text-zinc-600"
          />
        </label>

        {!isAdjust && (
          <div className="flex gap-2">
            {QUICK_AMOUNTS.map((amount) => (
              <button key={amount} type="button" onClick={() => addAmount(amount)} className="press h-11 rounded-full bg-foreground/[0.07] px-5 text-[17px] font-medium tabular-nums text-zinc-200">
                +{amount}
              </button>
            ))}
            {/* Tudo só no saque, onde faz sentido. */}
            {isWithdrawal && (
              <button type="button" onClick={useFullBalance} className="press h-11 rounded-full bg-foreground/[0.07] px-5 text-[17px] font-medium text-zinc-200">
                Tudo
              </button>
            )}
          </div>
        )}

        <div className="flex items-center justify-between gap-3 px-1 text-[15px]">
          <span className="text-zinc-400">{isAdjust ? "Ajuste" : "Saldo depois"}</span>
          <span className="font-semibold tabular-nums">
            {isAdjust
              ? typed
                ? formatMoney(diff, { signed: true })
                : `disponível ${formatMoney(available)}`
              : `${formatMoney(balance)} → ${formatMoney(projectedBalance)}`}
          </span>
        </div>
        {isAdjust && openStake > 0 && (
          <p className="px-1 text-sm text-zinc-500">Digite o saldo disponível que a casa mostra. {formatMoney(openStake)} em apostas abertas já ficam de fora.</p>
        )}
        <p className="flex items-center gap-2 px-1 text-[15px] text-zinc-400">
          <CalendarBlank size={18} /> Hoje, {formatTime(new Date())}
        </p>
        {!isAdjust && adjustType && (
          <button type="button" onClick={() => setTypeId(adjustType.id)} className="px-1 text-sm text-zinc-500 underline-offset-4 hover:underline">
            O saldo não bate com o da casa? Ajustar para o saldo real
          </button>
        )}
      </div>
    </BottomSheet>
  );
}
