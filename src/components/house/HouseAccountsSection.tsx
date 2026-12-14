import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Pause, Play, Plus, Trash, UsersThree } from "@phosphor-icons/react";
import { toast } from "sonner";
import {
  createHouseAccount,
  deleteHouseAccount,
  updateHouseAccount,
  type HouseAccountDto,
} from "@/api/routes/house-accounts";
import { HOUSE_ACCOUNTS_KEY, useAccountsOfHouse } from "@/hooks/queries/use-house-accounts";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SectionLabel } from "@/components/ui/section-label";
import { cn } from "@/lib/utils";

function errorMessage(err: unknown, fallback: string) {
  const msg = (err as { response?: { data?: { message?: unknown } } })?.response?.data?.message;
  return typeof msg === "string" ? msg : fallback;
}

/**
 * Múltiplas contas na mesma casa. Com duas ou mais ativas, o limite (🚦) das
 * tips vale em cada uma: R$ 50 com 2 contas vira R$ 100, e o Planilhar divide
 * a aposta entre elas. Uma conta só não muda nada, por isso o primeiro toque
 * já cria duas.
 */
export function HouseAccountsSection({ houseId, className }: { houseId: number; className?: string }) {
  const qc = useQueryClient();
  const { all, active } = useAccountsOfHouse(houseId);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<{ id: number; name: string } | null>(null);
  const [removing, setRemoving] = useState<HouseAccountDto | null>(null);

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: HOUSE_ACCOUNTS_KEY });
    // A lista de tips traz a stake recomendada com o limite somado.
    void qc.invalidateQueries({ queryKey: ["tips"] });
  };

  const run = async (fn: () => Promise<unknown>, fallback: string) => {
    setBusy(true);
    try {
      await fn();
      refresh();
    } catch (err) {
      toast.error(errorMessage(err, fallback));
    } finally {
      setBusy(false);
    }
  };

  const addFirstTwo = () =>
    run(async () => {
      await createHouseAccount(houseId, "Conta 1");
      await createHouseAccount(houseId, "Conta 2");
    }, "Não deu pra adicionar as contas.");
  const add = () => run(() => createHouseAccount(houseId), "Não deu pra adicionar a conta.");
  const toggle = (a: HouseAccountDto) =>
    run(() => updateHouseAccount(a.id, { isActive: !a.isActive }), "Não deu pra mudar a conta.");
  const rename = () => {
    if (!editing) return;
    const name = editing.name.trim();
    const current = all.find((a) => a.id === editing.id);
    setEditing(null);
    if (!name || name === current?.name) return;
    void run(() => updateHouseAccount(editing.id, { name }), "Não deu pra renomear a conta.");
  };

  return (
    <section className={cn("space-y-2", className)}>
      <SectionLabel as="h3" count={all.length || undefined}>
        Contas
      </SectionLabel>

      {all.length === 0 ? (
        <div className="rounded-2xl bg-foreground/[0.045] p-4">
          <p className="text-[15px] text-zinc-300">Tem mais de uma conta nessa casa?</p>
          <p className="mt-1 text-sm text-zinc-500">
            Cadastre as contas e o limite das tips vale em cada uma: limite de R$ 50 com 2 contas vira R$ 100, e o
            Planilhar divide a aposta entre elas.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={addFirstTwo}
            className="press mt-3 flex h-11 items-center gap-2 rounded-xl bg-foreground/[0.07] px-4 text-[15px] font-medium text-accent-text disabled:opacity-50"
          >
            <UsersThree size={18} /> Tenho 2 contas aqui
          </button>
        </div>
      ) : (
        <>
          <ul className="overflow-hidden rounded-2xl bg-card">
            {all.map((a, i) => (
              <li
                key={a.id}
                className={cn("flex items-center gap-3 py-2 pl-4 pr-1", i > 0 && "border-t border-border")}
              >
                <span
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold tabular-nums",
                    a.isActive ? "bg-accent/15 text-accent-text" : "bg-foreground/[0.07] text-zinc-500",
                  )}
                  aria-hidden="true"
                >
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  {editing?.id === a.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        rename();
                      }}
                      className="flex items-center gap-1"
                    >
                      <label htmlFor={`conta-${a.id}`} className="sr-only">
                        Nome da conta
                      </label>
                      <input
                        id={`conta-${a.id}`}
                        autoFocus
                        maxLength={40}
                        value={editing.name}
                        onChange={(e) => setEditing({ id: a.id, name: e.target.value })}
                        onBlur={rename}
                        className="h-10 w-full min-w-0 rounded-lg border border-border bg-background px-2 text-[15px]"
                      />
                      <button type="submit" aria-label="Salvar nome" className="flex h-10 w-10 shrink-0 items-center justify-center text-accent-text">
                        <Check size={18} weight="bold" />
                      </button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setEditing({ id: a.id, name: a.name })}
                      className="block w-full truncate text-left text-[16px]"
                      aria-label={`Renomear ${a.name}`}
                    >
                      {a.name}
                    </button>
                  )}
                  <span className={cn("block text-[13px]", a.isActive ? "text-zinc-500" : "text-warning")}>
                    {a.isActive ? "ativa" : "pausada · fora da soma do limite"}
                  </span>
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => toggle(a)}
                  aria-label={a.isActive ? `Pausar ${a.name}` : `Reativar ${a.name}`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-zinc-400 hover:bg-foreground/[0.07] disabled:opacity-50"
                >
                  {a.isActive ? <Pause size={18} /> : <Play size={18} />}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setRemoving(a)}
                  aria-label={`Remover ${a.name}`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-zinc-400 hover:bg-foreground/[0.07] disabled:opacity-50"
                >
                  <Trash size={18} />
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            disabled={busy}
            onClick={add}
            className="press flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-foreground/20 text-[15px] font-medium text-accent-text disabled:opacity-50"
          >
            <Plus size={18} /> Adicionar conta
          </button>
          <p className="px-1 text-[13px] text-zinc-500">
            {active.length >= 2
              ? `${active.length} contas ativas: o limite das tips vale em cada uma.`
              : "Com uma conta ativa só, a casa funciona como uma conta única."}
          </p>
        </>
      )}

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
    </section>
  );
}
