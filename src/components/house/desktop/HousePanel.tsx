import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowRight, ArrowSquareOut, ArrowUp, CaretRight } from "@phosphor-icons/react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { RowMenuButton } from "@/components/ui/row-menu-button";
import { Skeleton } from "@/components/ui/skeleton";
import { DK_SECONDARY } from "@/components/desktop/styles";
import { getTransactions } from "@/api/routes/get-transaction";
import type { HouseBalanceDto } from "@/api/routes/get-houses";
import { useAccountsOfHouse } from "@/hooks/queries/use-house-accounts";
import { houseMoney } from "@/lib/house-groups";
import { siteLabel } from "@/lib/house-url";
import { formatInt, formatMoney, formatPercent, formatTime, houseDisplayName, signColor } from "@/lib/format";
import { cn } from "@/lib/utils";
import { TransactionActions } from "../TransactionActions";
import { AccountsDialog, MOVE_KINDS, type MoveKind } from "./house-dialogs";

const day = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });
const SHORT = 5;

function Stat({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className="flex justify-between gap-3 py-2 text-[13px]">
      <dt className="text-ink3">{label}</dt>
      <dd className={cn("font-medium tabular-nums", className)}>{value}</dd>
    </div>
  );
}

function Movements({ house }: { house: HouseBalanceDto }) {
  const [all, setAll] = useState(false);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["transactions", house.houseId],
    queryFn: () => getTransactions({ houseId: house.houseId }),
  });
  const ordered = [...(data ?? [])].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  if (isPending) {
    return (
      <div role="status" aria-label="Carregando movimentações" className="mt-1">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex h-[52px] items-center justify-between border-b border-line last:border-b-0">
            <span className="space-y-2">
              <Skeleton className="h-3 w-20" delay={i * 60} />
              <Skeleton className="h-2.5 w-24" delay={i * 60} />
            </span>
            <Skeleton className="h-3 w-16" delay={i * 60} />
          </div>
        ))}
      </div>
    );
  }
  if (isError) {
    return (
      <p className="mt-2 text-[13px] text-ink3">
        Não deu para carregar. <button type="button" onClick={() => void refetch()} className="text-accent-text hover:underline">Tentar de novo</button>
      </p>
    );
  }
  if (!ordered.length) return <p className="mt-2 text-[13px] text-ink3">Nenhum depósito ou saque registrado nesta casa.</p>;
  return (
    <>
      <ul>
        {(all ? ordered : ordered.slice(0, SHORT)).map((mov) => {
          const value = Number(mov.value);
          const label = MOVE_KINDS.find((k) => k.value === mov.transactionType)?.label ?? mov.transactionType;
          return (
            <li key={mov.id} className="border-b border-line last:border-b-0">
              <TransactionActions
                tx={mov}
                balance={Number(house.realHouseBalance)}
                onChanged={() => void refetch()}
                trigger={(edit) => (
                  <button type="button" onClick={edit} aria-label={`Corrigir ${label.toLowerCase()} de ${formatMoney(value, { signed: true })}`} className="flex h-[52px] w-full items-center justify-between gap-3 text-left hover:bg-surface2/60">
                    <span className="min-w-0">
                      <span className="block text-[13px]">{label}</span>
                      <span className="block text-[12px] tabular-nums text-ink3">
                        {day.format(new Date(mov.createdAt)).replace(".", "")}, {formatTime(mov.createdAt)}
                      </span>
                    </span>
                    <span className="shrink-0 text-[13px] font-medium tabular-nums">{formatMoney(value, { signed: true })}</span>
                  </button>
                )}
              />
            </li>
          );
        })}
      </ul>
      {ordered.length > SHORT && (
        <button type="button" onClick={() => setAll(!all)} className="mt-2 text-[12px] text-accent-text hover:underline">
          {all ? "Mostrar menos" : `Ver todas (${formatInt(ordered.length)})`}
        </button>
      )}
    </>
  );
}

export function HousePanel({ house, onMove }: { house: HouseBalanceDto; onMove: (kind: MoveKind) => void }) {
  const [accountsOpen, setAccountsOpen] = useState(false);
  const { all: accounts } = useAccountsOfHouse(house.houseId);
  const { available, open, shortfall } = houseMoney(house);
  const profit = Number(house.totalBetProfit);
  const pending = Number(house.pendingBets);
  const bets = Number(house.totalBets);
  const decided = Number(house.wonBets) + Number(house.lostBets);
  const roi = Number(house.roi ?? 0);
  const name = houseDisplayName(house.houseName);

  return (
    <div className="p-6">
      <div className="flex items-center gap-2">
        <h2 className="min-w-0 flex-1 truncate text-[15px] font-semibold">{name}</h2>
        {house.websiteUrl && (
          // noreferrer junto do _blank: sem ele a aba da casa recebe window.opener.
          <a href={house.websiteUrl} target="_blank" rel="noopener noreferrer" aria-label={`Abrir site da ${name}`} title={`Abrir ${siteLabel(house.websiteUrl)}`} className="grid size-8 place-items-center rounded-md text-ink2 hover:bg-surface2">
            <ArrowSquareOut size={15} />
          </a>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <RowMenuButton aria-label={`Ações da ${name}`} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onMove("DEPOSIT")}>Nova movimentação</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onMove("ADJUSTMENT")}>Ajustar saldo</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setAccountsOpen(true)}>Contas</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <p className="mt-3 text-[28px] font-semibold leading-none tabular-nums">{formatMoney(available)}</p>
      <p className="mt-2 text-[12px] tabular-nums text-ink3">
        {open > 0 ? `mais ${formatMoney(open)} em ${pending} ${pending === 1 ? "aposta aberta" : "apostas abertas"}` : "nada preso em aposta aberta"}
      </p>

      {shortfall < 0 && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-md bg-warn-soft px-3.5 py-2.5">
          <p className="text-[12px] text-warning">A conferir: {formatMoney(shortfall)} sem lançamento</p>
          <button type="button" onClick={() => onMove("ADJUSTMENT")} className="shrink-0 text-[12px] font-semibold text-warning hover:underline">Conciliar</button>
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => onMove("DEPOSIT")} className={cn(DK_SECONDARY, "w-full")}>
          <ArrowDown size={14} /> Depositar
        </button>
        <button type="button" onClick={() => onMove("WITHDRAWAL")} className={cn(DK_SECONDARY, "w-full")}>
          <ArrowUp size={14} /> Sacar
        </button>
      </div>

      <h3 className="mt-5 text-[13px] font-semibold">Movimentações</h3>
      <Movements key={house.houseId} house={house} />

      <h3 className="mt-5 text-[13px] font-semibold">Números</h3>
      <dl className="mt-1 divide-y divide-line">
        <Stat label="Apostas" value={`${formatInt(bets)}${pending ? ` · ${formatInt(pending)} abertas` : ""}`} />
        <Stat label="Total apostado" value={formatMoney(Number(house.totalStake))} />
        <Stat label="Lucro em apostas" value={formatMoney(profit, { signed: true })} className={signColor(profit)} />
        <Stat label="Depósitos" value={formatMoney(Number(house.totalDeposit))} />
        <Stat label="Saques" value={formatMoney(Number(house.totalWithdrawal))} />
        <Stat label="Taxa de acerto" value={formatPercent(decided > 0 ? Number(house.wonBets) / decided : 0)} />
        <Stat label="ROI" value={formatPercent(roi, { signed: true })} className={signColor(roi)} />
      </dl>

      <button type="button" onClick={() => setAccountsOpen(true)} className="mt-2 flex w-full items-center justify-between border-t border-line py-3 text-[13px] hover:text-accent-text">
        <span className="text-ink3">Contas nesta casa</span>
        <span className="flex items-center gap-1 font-medium">{accounts.length || 1} <CaretRight size={12} /></span>
      </button>

      <Link to={`/bets?houseId=${house.houseId}&period=tudo`} className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-accent-text hover:underline">
        Ver apostas da {name} <ArrowRight size={14} />
      </Link>

      {accountsOpen && <AccountsDialog houseId={house.houseId} houseName={house.houseName} onClose={() => setAccountsOpen(false)} />}
    </div>
  );
}
