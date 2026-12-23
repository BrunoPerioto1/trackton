import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Check, PencilSimple, Plus, SlidersHorizontal, Trash } from "@phosphor-icons/react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { DeskModal, DeskModalBody, DeskModalFooter } from "@/components/desktop/modal";
import { DK_PRIMARY, DK_SECONDARY } from "@/components/desktop/styles";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createTransaction, getTransactionTypes } from "@/api/routes/get-transaction";
import { createHouseAccount, deleteHouseAccount, updateHouseAccount, type HouseAccountDto } from "@/api/routes/house-accounts";
import type { HouseBalanceDto } from "@/api/routes/get-houses";
import { HOUSE_ACCOUNTS_KEY, useAccountsOfHouse } from "@/hooks/queries/use-house-accounts";
import { useInvalidateBetData } from "@/hooks/queries/use-invalidate";
import { actionToast } from "@/lib/action-toast";
import { getErrorMessage } from "@/lib/api-error";
import { centsToDisplay, formatMoney, houseDisplayName } from "@/lib/format";
import { cn } from "@/lib/utils";

export type MoveKind = "DEPOSIT" | "WITHDRAWAL" | "ADJUSTMENT";

export const MOVE_KINDS: { value: MoveKind; label: string; icon: typeof ArrowDown }[] = [
  { value: "DEPOSIT", label: "Depósito", icon: ArrowDown },
  { value: "WITHDRAWAL", label: "Saque", icon: ArrowUp },
  { value: "ADJUSTMENT", label: "Ajuste", icon: SlidersHorizontal },
];

/** Depósito · Saque · Ajuste, o mesmo seletor na nova e na correção. */
export function KindSwitch({ value, onChange, disabled }: { value: MoveKind; onChange: (k: MoveKind) => void; disabled?: boolean }) {
  return (
    <div role="radiogroup" aria-label="Tipo" className="grid grid-cols-3 gap-1 rounded-md border border-line p-1">
      {MOVE_KINDS.map((k) => (
        <button
          key={k.value}
          type="button"
          role="radio"
          aria-checked={value === k.value}
          disabled={disabled}
          onClick={() => onChange(k.value)}
          className={cn(
            "flex h-8 items-center justify-center gap-1.5 rounded-md text-[13px] font-medium",
            value === k.value ? "bg-surface2" : "text-ink3 hover:text-foreground",
          )}
        >
          <k.icon size={13} /> {k.label}
        </button>
      ))}
    </div>
  );
}

export function MoneyInput({ label, cents, typed, onChange, hint, disabled, prefix }: {
  label: string;
  cents: number;
  typed: boolean;
  onChange: (cents: number, typed: boolean) => void;
  hint?: string;
  disabled?: boolean;
  prefix?: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-[12px] text-ink2">
      {label}
      <span className="flex h-10 items-center gap-2 rounded-md border border-line bg-background px-3 focus-within:border-accent">
        {prefix}
        <span className="text-[13px] text-foreground">R$</span>
        <input
          autoFocus
          inputMode="numeric"
          placeholder="0,00"
          disabled={disabled}
          value={typed ? centsToDisplay(cents) : ""}
          onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, "")) || 0, e.target.value !== "")}
          className="min-w-0 flex-1 bg-transparent text-[13px] tabular-nums text-foreground outline-none"
        />
        {hint && <span className="shrink-0 whitespace-nowrap text-ink3">{hint}</span>}
      </span>
    </label>
  );
}

/** Sem `house` (botão do topo) pede a casa primeiro. */
export function NewMovementDialog({
  houses,
  house: initialHouse,
  kind: initialKind = "DEPOSIT",
  onClose,
}: {
  houses: HouseBalanceDto[];
  house: HouseBalanceDto | null;
  kind?: MoveKind;
  onClose: () => void;
}) {
  const invalidate = useInvalidateBetData();
  const types = useQuery({ queryKey: ["transaction-types"], queryFn: getTransactionTypes, staleTime: Infinity });
  const [houseId, setHouseId] = useState<number | null>(initialHouse?.houseId ?? null);
  const [kind, setKind] = useState<MoveKind>(initialKind);
  const [cents, setCents] = useState(0);
  const [typed, setTyped] = useState(false);
  const [busy, setBusy] = useState(false);

  const house = houses.find((h) => h.houseId === houseId) ?? initialHouse;
  const sorted = useMemo(() => [...houses].sort((a, b) => a.houseName.localeCompare(b.houseName)), [houses]);
  // "Ajuste": digita-se o saldo que a casa mostra e grava só a diferença. A
  // casa já desconta as apostas em aberto; aqui a pendente ainda conta como
  // saldo, então elas saem da comparação.
  const adjust = kind === "ADJUSTMENT";
  const openStake = Number(house?.openStake ?? 0);
  const real = Number(house?.realHouseBalance ?? 0);
  const available = real - openStake;
  const diff = Math.round(cents - available * 100) / 100;
  const typeId = types.data?.find((t) => t.name === kind)?.id;
  const valid = !!house && !!typeId && (adjust ? typed && diff !== 0 : cents > 0);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || !house || !typeId) return;
    setBusy(true);
    try {
      await createTransaction({ houseId: house.houseId, transactionTypeId: typeId, value: adjust ? diff : cents / 100 });
      await invalidate();
      actionToast.success({ title: "Movimentação adicionada" });
      onClose();
    } catch (err) {
      actionToast.error({ description: getErrorMessage(err, "Não foi possível adicionar.") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <DeskModal open onClose={() => !busy && onClose()} title="Nova movimentação" subtitle={initialHouse ? houseDisplayName(initialHouse.houseName) : "Escolha a casa"}>
      <form onSubmit={submit}>
        <DeskModalBody>
          {!initialHouse && (
            <label className="flex flex-col gap-1.5 text-[12px] text-ink2">
              Casa
              <Select value={houseId?.toString() ?? ""} onValueChange={(v) => setHouseId(Number(v))}>
                <SelectTrigger className="h-10 min-h-10 rounded-md border-line bg-background text-[13px] sm:min-h-10 sm:text-[13px]">
                  <SelectValue placeholder="Escolha" />
                </SelectTrigger>
                <SelectContent>
                  {sorted.map((h) => (
                    <SelectItem key={h.houseId} value={h.houseId.toString()}>{houseDisplayName(h.houseName)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
          )}
          <KindSwitch value={kind} onChange={setKind} disabled={busy} />
          <MoneyInput
            label={adjust ? "Saldo que a casa mostra" : "Valor"}
            cents={cents}
            typed={typed}
            disabled={busy}
            onChange={(c, t) => {
              setCents(c);
              setTyped(t);
            }}
            hint={
              !house ? undefined : adjust ? (typed ? `ajuste ${formatMoney(diff, { signed: true })}` : `disponível ${formatMoney(available)}`) : `saldo atual ${formatMoney(real)}`
            }
          />
          {adjust && openStake > 0 && (
            <p className="text-[12px] text-ink3">{formatMoney(openStake)} em apostas abertas já ficam de fora dessa conta.</p>
          )}
          {types.isError && <p className="text-[12px] text-danger">Não deu para carregar os tipos. Feche e abra de novo.</p>}
        </DeskModalBody>
        <DeskModalFooter>
          <button type="button" onClick={onClose} disabled={busy} className={DK_SECONDARY}>Cancelar</button>
          <button type="submit" disabled={!valid || busy} className={DK_PRIMARY}>
            <Check size={14} weight="bold" /> {busy ? "Enviando…" : "Adicionar"}
          </button>
        </DeskModalFooter>
      </form>
    </DeskModal>
  );
}

/** Contas da casa: nome, ligada ou pausada, excluir (com confirmação). */
export function AccountsDialog({ houseId, houseName, onClose }: { houseId: number; houseName: string; onClose: () => void }) {
  const qc = useQueryClient();
  const { all } = useAccountsOfHouse(houseId);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<{ id: number; name: string } | null>(null);
  const [removing, setRemoving] = useState<HouseAccountDto | null>(null);
  useEffect(() => setEditing(null), [houseId]);

  const run = async (fn: () => Promise<unknown>, fallback: string) => {
    setBusy(true);
    try {
      await fn();
      void qc.invalidateQueries({ queryKey: HOUSE_ACCOUNTS_KEY });
      // A lista de tips traz a stake recomendada com o limite somado.
      void qc.invalidateQueries({ queryKey: ["tips"] });
    } catch (err) {
      toast.error(getErrorMessage(err, fallback));
    } finally {
      setBusy(false);
    }
  };
  const rename = () => {
    if (!editing) return;
    const name = editing.name.trim();
    const current = all.find((a) => a.id === editing.id);
    setEditing(null);
    if (!name || name === current?.name) return;
    void run(() => updateHouseAccount(editing.id, { name }), "Não deu pra renomear a conta.");
  };
  // Uma conta só não muda nada: o primeiro toque já cria duas.
  const add = () =>
    run(async () => {
      if (all.length) return createHouseAccount(houseId);
      await createHouseAccount(houseId, "Conta 1");
      await createHouseAccount(houseId, "Conta 2");
    }, "Não deu pra adicionar a conta.");

  return (
    <>
      <DeskModal open onClose={onClose} title={`Contas na ${houseDisplayName(houseName)}`} subtitle="O limite da tip vale em cada uma">
        <DeskModalBody>
          {all.length === 0 ? (
            <p className="text-[13px] leading-relaxed text-ink2">
              Com duas contas ou mais, o limite das tips vale em cada uma: R$ 50 com 2 contas vira R$ 100, e o Planilhar
              divide a aposta entre elas.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {all.map((a) => (
                <li key={a.id} className="flex items-center gap-2 py-2.5">
                  <div className="min-w-0 flex-1">
                    {editing?.id === a.id ? (
                      <input
                        autoFocus
                        maxLength={40}
                        aria-label="Nome da conta"
                        value={editing.name}
                        onChange={(e) => setEditing({ id: a.id, name: e.target.value })}
                        onBlur={rename}
                        onKeyDown={(e) => e.key === "Enter" && rename()}
                        className="h-8 w-full rounded-md border border-line bg-background px-2 text-[13px] outline-none focus:border-accent"
                      />
                    ) : (
                      <p className="truncate text-[14px] font-medium">{a.name}</p>
                    )}
                    <p className={cn("text-[12px]", a.isActive ? "text-ink3" : "text-warning")}>{a.isActive ? "ativa" : "pausada"}</p>
                  </div>
                  <button type="button" aria-label={`Renomear ${a.name}`} onClick={() => setEditing({ id: a.id, name: a.name })} className="grid size-8 place-items-center rounded-md text-ink2 hover:bg-surface2">
                    <PencilSimple size={15} />
                  </button>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={a.isActive}
                    aria-label={`Conta ${a.name} ativa`}
                    disabled={busy}
                    onClick={() => void run(() => updateHouseAccount(a.id, { isActive: !a.isActive }), "Não deu pra mudar a conta.")}
                    className={cn("flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors disabled:opacity-50", a.isActive ? "justify-end bg-accent" : "justify-start bg-surface2")}
                  >
                    <span className="size-4 rounded-full bg-white shadow" />
                  </button>
                  <button type="button" aria-label={`Remover ${a.name}`} disabled={busy} onClick={() => setRemoving(a)} className="grid size-8 place-items-center rounded-md text-ink3 hover:bg-surface2 hover:text-danger">
                    <Trash size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </DeskModalBody>
        <DeskModalFooter>
          <button type="button" disabled={busy} onClick={() => void add()} className={DK_SECONDARY}>
            <Plus size={14} /> {all.length ? "Adicionar conta" : "Tenho 2 contas aqui"}
          </button>
          <button type="button" onClick={onClose} className={DK_PRIMARY}>
            <Check size={14} weight="bold" /> Pronto
          </button>
        </DeskModalFooter>
      </DeskModal>
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={`Remover ${removing?.name ?? "conta"}?`}
        description="As apostas já registradas continuam com a parte dela. Se a casa só limitou a conta, pausar mantém ela na lista."
        confirmLabel="Remover"
        destructive
        pending={busy}
        onConfirm={() => {
          const target = removing;
          setRemoving(null);
          if (target) void run(() => deleteHouseAccount(target.id), "Não deu pra remover a conta.");
        }}
      />
    </>
  );
}
