import { HouseBalanceDto } from "@/api/routes/get-houses";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { RowMenuButton } from "@/components/ui/row-menu-button";
import { ArrowSquareOut } from "@phosphor-icons/react";
import { siteLabel } from "@/lib/house-url";
import { cn } from "@/lib/utils";
import { formatMoney, houseDisplayName, signColor } from "@/lib/format";
import { HouseAvatar } from "@/components/ui/house-avatar";
import { formatIdleDays, houseActivity } from "@/lib/house-activity";
import { HouseActivityBadge } from "./HouseActivityBadge";
import { HouseFlagBadges } from "./HouseFlags";
import { useHouseSiteOpener } from "@/hooks/use-house-site-opener";
import { vpnStatusText } from "@/lib/vpn";
import { houseMoney } from "@/lib/house-groups";

interface HouseListItemProps {
  house: HouseBalanceDto;
  // Maior saldo exibido na lista — a barra é proporcional a ele, então a
  // escala é a mesma pra todas as linhas.
  maxBalance: number;
  /** Dias sem apostar até sugerir saque (preferência do usuário). */
  staleDays: number;
  onViewDetails?: (houseId: number) => void;
  onOpenHistory?: (house: HouseBalanceDto) => void;
  onNewTransaction?: (house: HouseBalanceDto) => void;
  /** Casa no vermelho: abre a movimentação já em "Saldo real". */
  onConciliate?: (house: HouseBalanceDto) => void;
}

export const HOUSE_GRID =
  "grid items-center gap-3 grid-cols-[28px_minmax(140px,1fr)_minmax(120px,1.4fr)_110px_96px_32px_32px]";

export function HouseListItem({ house, maxBalance, staleDays, onViewDetails, onOpenHistory, onNewTransaction, onConciliate }: HouseListItemProps) {
  // Casa não fica te devendo: saldo real negativo é lançamento faltando, não
  // dinheiro. A linha mostra o saldo clampado em zero e marca "a conferir"; o
  // valor negativo em si fica no detalhe da casa.
  const real = Number(house.realHouseBalance);
  // Número grande = disponível (o que o site da casa mostra); o que está
  // preso em aposta aberta vem separado na linha de baixo.
  const { available: balance, open, shortfall } = houseMoney(house);
  const profit = Number(house.totalBetProfit);
  const stake = Number(house.totalStake);
  const bets = Number(house.totalBets);
  // Saldo zerado não ganha barra: um traço de 2px em "R$ 0,00" só polui.
  const width = maxBalance > 0 ? (balance / maxBalance) * 100 : 0;
  const activity = houseActivity(house.lastBetAt, balance, staleDays);
  const site = useHouseSiteOpener(!!house.requiresVpn);

  return (
    <div className={cn(HOUSE_GRID, "px-2 -mx-2 py-2.5 rounded-md border-b border-border last:border-b-0 hover:bg-foreground/[0.03] transition-colors")}>
      <HouseAvatar name={house.houseName} className="h-7 w-7 rounded-[7px] text-[11px]" />

      <div className="min-w-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <p className="text-sm font-medium truncate">{houseDisplayName(house.houseName)}</p>
          <HouseActivityBadge activity={activity} />
          <HouseFlagBadges requiresVpn={house.requiresVpn} acceptsCrypto={house.acceptsCrypto} vpn={site.vpn} />
        </div>
        {/* A opacidade fica só no texto de apoio: no <p> inteiro ela apagava
            também o "a conferir" e o botão (opacity-100 no filho não desfaz a
            do pai). O botão sai do truncate pra nunca ser cortado. */}
        <div className="flex min-w-0 items-center gap-2 text-xs">
          <p className="min-w-0 truncate">
            <span className="opacity-45">
              {bets} {bets === 1 ? "aposta" : "apostas"} · Stake {formatMoney(stake)}
              {open > 0 && <> · {formatMoney(open)} em aberto</>}
            </span>
            {shortfall < 0 && (
              <span className="text-danger">
                <span className="opacity-45 text-foreground"> · </span>a conferir {formatMoney(shortfall)}
              </span>
            )}
          </p>
          {shortfall < 0 && onConciliate && (
            <button
              type="button"
              onClick={() => onConciliate(house)}
              className="press inline-flex h-6 shrink-0 items-center rounded-md border border-foreground/15 px-2 text-[11px] font-medium text-zinc-200 transition-colors hover:border-foreground/30 hover:bg-foreground/[0.05]"
            >
              Conciliar
            </button>
          )}
        </div>
      </div>

      {/* A barra é o que faz a lista ser lida de relance: compara saldos sem
          o olho ter que ler número por número. */}
      <div className="h-[3px] rounded-full bg-foreground/[0.08] overflow-hidden">
        <div className={cn("h-full rounded-full", shortfall < 0 ? "bg-danger" : "bg-accent")} style={{ width: `${width}%` }} />
      </div>

      <span className="text-right">
        <span
          className={cn("block text-sm tabular-nums", balance === 0 && "opacity-45")}
          title={open > 0 ? `Disponível · ${formatMoney(open)} em apostas abertas` : "Disponível"}
        >
          {formatMoney(balance)}
        </span>
        <span className={cn("block text-xs tabular-nums", signColor(profit))}>
          {formatMoney(profit, { signed: true })}
        </span>
      </span>

      {/* Última aposta, não última movimentação: é o que diz se a casa está em uso. */}
      <span className="text-right text-xs tabular-nums" title="Última aposta">
        {activity.kind === "never" ? (
          <span className="opacity-45">—</span>
        ) : (
          <span className={activity.kind === "withdraw" ? "text-warning" : "opacity-45"}>
            aposta {formatIdleDays(activity.days)}
          </span>
        )}
      </span>

      {/* Célula vazia quando não há link: a coluna fica, pra grade não desalinhar. */}
      {house.websiteUrl ? (
        <Button
          asChild
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-foreground/55 hover:text-foreground hover:bg-foreground/[0.07]"
        >
          <a
            href={house.websiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => site.open(house, e)}
            aria-label={`Abrir site da ${house.houseName}`}
            title={
              house.requiresVpn
                ? `Abrir ${siteLabel(house.websiteUrl)} · ${vpnStatusText(site.vpn.status, site.vpn.country)}`
                : `Abrir ${siteLabel(house.websiteUrl)}`
            }
          >
            <ArrowSquareOut size={16} />
          </a>
        </Button>
      ) : (
        <span />
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <RowMenuButton aria-label={`Ações da ${house.houseName}`} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => onViewDetails?.(house.houseId)}>Ver detalhes</DropdownMenuItem>
          <DropdownMenuItem onClick={() => onNewTransaction?.(house)}>Nova movimentação</DropdownMenuItem>
          <DropdownMenuItem onClick={() => onOpenHistory?.(house)}>Histórico</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {site.dialog}
    </div>
  );
}
