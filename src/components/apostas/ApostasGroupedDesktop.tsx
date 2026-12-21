import { CaretDown, CaretRight } from "@phosphor-icons/react";
import { SelectCheckButton } from "@/components/ui/select-check";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { AnimatedSignedCurrency } from "@/components/ui/animated-currency";
import { betDate, betIdsOfMonth, groupCheckState, type MonthGroup } from "@/lib/bet-grouping";
import { groupSameGame } from "@/lib/bet-same-game";
import { betLegs } from "@/lib/bet-legs";
import { formatTime } from "@/lib/format";
import { type BetItem, ResultIdEnum } from "@/api/routes/get-bets";
import type { BulkSelection } from "@/hooks/apostas/use-bulk-selection";
import { BET_GRID, BetRowDesktop } from "./BetRowDesktop";

interface ApostasGroupedDesktopProps {
  groups: MonthGroup[];
  selection: BulkSelection;
  orderedIds: number[];
  isMonthOpen: (key: string) => boolean;
  onToggleMonth: (key: string) => void;
  onEdit?: (aposta: BetItem) => void;
  onDelete?: (id: number) => void;
  onDuplicate?: (aposta: BetItem) => void;
  onFinalize?: (id: number, resultId: ResultIdEnum, cashoutValue?: number) => void;
}

// Linhas do mês chegando: o mês abre na hora e as linhas entram depois.
function MonthRowsSkeleton() {
  return (
    <div className="pb-4 space-y-2" aria-label="Carregando apostas do mês">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-9 rounded-md" delay={i * 60} />
      ))}
    </div>
  );
}

// Cabeçalho de colunas. O `px-2 -mx-2` repete o das linhas — sem ele o
// cabeçalho ficava 8px deslocado e as colunas pareciam tortas.
function ColumnHeader() {
  return (
    <div className={cn(BET_GRID, "px-2 -mx-2 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted")}>
      <span />
      <span>Hora</span>
      <span>Casa</span>
      <span>Evento</span>
      <span className="text-right">Odd</span>
      <span className="text-right">Valor</span>
      <span className="text-right">Resultado</span>
      <span>Status</span>
      <span />
    </div>
  );
}

// Cabeçalho do jogo, nas mesmas colunas das linhas: hora, jogo e quantas
// apostas. Sem valor somado: o dinheiro fica em cada aposta.
// Bloco de um jogo (ou de uma múltipla): borda e fundo discretos.
const BLOCK = "min-w-0 -mx-2 my-3 px-2 rounded-lg overflow-hidden border border-foreground/[0.06] bg-foreground/[0.015]";

// Na múltipla o título é "Múltipla" e a contagem é de jogos.
function GameHeader({ game, title, count }: { game: BetItem[]; title?: string; count?: string }) {
  return (
    <div className={cn(BET_GRID, "px-2 -mx-2 py-2.5 rounded-t-lg border-b border-foreground/[0.06] bg-foreground/[0.045]")}>
      <span />
      <span className="text-sm font-semibold tabular-nums opacity-80">{formatTime(betDate(game[0]))}</span>
      <p className="col-span-2 font-semibold text-[15px] tracking-tight truncate">
        {title ?? game[0].game}
        <span className="ml-2 text-xs font-normal tabular-nums opacity-45">· {count ?? `${game.length} ${game.length === 1 ? "aposta" : "apostas"}`}</span>
      </p>
      <span />
      <span />
      <span />
      <span />
      <span />
    </div>
  );
}

export function ApostasGroupedDesktop({
  groups,
  selection,
  orderedIds,
  isMonthOpen,
  onToggleMonth,
  onEdit,
  onDelete,
  onDuplicate,
  onFinalize,
}: ApostasGroupedDesktopProps) {
  return (
    <div className="min-w-0">
      {groups.map((month) => {
        const isOpen = isMonthOpen(month.key);
        const monthIds = betIdsOfMonth(month);
        const monthCheckState = groupCheckState(monthIds, selection.selected);
        // A semana não aparece na tela — só o mês e o dia. Achatar aqui evita
        // um nível de div que não desenha nada.
        const days = month.weeks.flatMap((w) => w.days);
        return (
          <section key={month.key} className="min-w-0 border-b border-border last:border-b-0">
            <div className="w-full flex items-center gap-2 py-3 min-w-0">
              {/* Mês fechado não tem linhas carregadas: não há o que marcar. */}
              {selection.selectionMode && monthIds.length > 0 && (
                <SelectCheckButton
                  checked={monthCheckState === true}
                  indeterminate={monthCheckState === "indeterminate"}
                  onClick={() => selection.toggleMany(monthIds)}
                  label={`Selecionar todas as apostas de ${month.label}`}
                />
              )}
              <button
                type="button"
                onClick={() => onToggleMonth(month.key)}
                className="flex items-baseline gap-2 min-w-0 flex-1 text-left"
              >
                {isOpen ? <CaretDown size={13} className="opacity-40 shrink-0" /> : <CaretRight size={13} className="opacity-40 shrink-0" />}
                <span className="font-semibold text-[15px] tracking-tight truncate">{month.label}</span>
                <span className="text-xs opacity-45 shrink-0">{month.count} apostas</span>
              </button>
              <AnimatedSignedCurrency value={month.total} className="text-sm font-semibold shrink-0" />
            </div>

            {isOpen && month.loading && days.length === 0 && <MonthRowsSkeleton />}
            {isOpen && days.length > 0 && (
              <div className="pb-4 min-w-0">
                <ColumnHeader />
                {days.map((day) => {
                  const dayIds = day.bets.map((b) => b.id);
                  const dayCheckState = groupCheckState(dayIds, selection.selected);
                  return (
                    <div key={day.key} className="min-w-0">
                      <div className="flex items-center gap-2 pt-3 pb-1 min-w-0">
                        {selection.selectionMode && (
                          <SelectCheckButton
                            checked={dayCheckState === true}
                            indeterminate={dayCheckState === "indeterminate"}
                            onClick={() => selection.toggleMany(dayIds)}
                            label={`Selecionar todas as apostas de ${day.label}`}
                          />
                        )}
                        <span className="text-xs font-medium uppercase tracking-wider text-muted truncate">{day.label}</span>
                        <span className="h-px flex-1 bg-border" />
                        <AnimatedSignedCurrency value={day.total} className="text-xs font-medium shrink-0" />
                      </div>
                      {/* Respiro entre linhas: selecionadas em sequência não
                          viram um bloco só. */}
                      <div className="space-y-1">
                        {groupSameGame(day.bets).map((game) => {
                          const row = (bet: BetItem, inGame = false) => (
                            <BetRowDesktop
                              key={bet.id}
                              aposta={bet}
                              inGame={inGame}
                              onEdit={onEdit}
                              onDelete={onDelete}
                              onDuplicate={onDuplicate}
                              onFinalize={onFinalize}
                              selection={selection}
                              orderedIds={orderedIds}
                            />
                          );
                          // Simples sempre no bloco do jogo, com uma aposta ou várias.
                          // Múltipla tem vários jogos: bloco só dela, com os
                          // jogos e palpites dentro, nunca junto das simples.
                          const multis = game.filter((b) => betLegs(b));
                          const simples = game.filter((b) => !betLegs(b));
                          return [
                            ...multis.map((b) => {
                              const n = betLegs(b)?.count ?? 0;
                              return (
                                <div key={`multipla-${b.id}`} role="group" aria-label={`Múltipla de ${n} jogos`} className={BLOCK}>
                                  <GameHeader game={[b]} title="Múltipla" count={`${n} jogos`} />
                                  {row(b, true)}
                                </div>
                              );
                            }),
                            simples.length > 0 && (
                              <div key={`jogo-${simples[0].id}`} role="group" aria-label={`${simples[0].game}, ${simples.length} ${simples.length === 1 ? "aposta" : "apostas"}`} className={BLOCK}>
                                <GameHeader game={simples} />
                                {/* Divisória fina entre as apostas do mesmo jogo. */}
                                <div className="divide-y divide-foreground/[0.05]">{simples.map((b) => row(b, true))}</div>
                              </div>
                            ),
                          ];
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
