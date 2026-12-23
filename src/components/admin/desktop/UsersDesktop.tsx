import { useState } from "react";
import { LockSimple, MagnifyingGlass, SignOut, Prohibit, ArrowCounterClockwise, SlidersHorizontal, Users, WarningCircle } from "@phosphor-icons/react";
import { DeskError, DeskState } from "@/components/desktop/kit";
import { DeskModal } from "@/components/desktop/modal";
import { DK_CONTROL, DK_SECONDARY, DK_CARD } from "@/components/desktop/styles";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { UserFilterGroups } from "@/components/admin/AdminUserParts";
import type { AdminUserActions, AdminUsersView, UserRow } from "@/hooks/admin/use-admin-users-view";
import { useWide } from "@/lib/desk-media";
import { formatSaoPaulo, ROLE_LABELS, ROLE_OPTIONS } from "@/lib/admin-health";
import { fromSaoPauloInput, toSaoPauloInput } from "@/lib/access";
import { accessDetail, accessLabel, displayName, shortDay, TONE_TEXT } from "@/lib/admin-users";
import { formatInt } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AdminCard, AdminLayout, Badge, Chips } from "./AdminLayout";
import { AdminRowsSkeleton } from "./AdminSkeleton";

const GRID = "grid grid-cols-[minmax(0,1fr)_140px_130px_70px] items-center gap-3 px-6";
const ROLE_CHOICES = ROLE_OPTIONS.map((id) => ({ value: String(id), label: ROLE_LABELS[id] }));

function Line({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-10 items-center justify-between gap-4 border-b border-line py-2 text-[13px]">
      <dt className="text-ink3">{label}</dt>
      <dd className="min-w-0 text-right">{children}</dd>
    </div>
  );
}

function Panel({ row: { user, state }, actions }: { row: UserRow; actions: AdminUserActions }) {
  const [date, setDate] = useState<string | null>(null);
  const isMe = user.id === actions.meId;
  const pending = actions.pendingFor(user.id);
  const access = accessDetail(user, state, isMe);
  const link = "text-[12px] text-accent-text hover:underline disabled:opacity-45";

  return (
    <div className="p-6">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-[16px] font-semibold">{displayName(user)}</h2>
        {isMe && <Badge>você</Badge>}
        {!state.active && <Badge>Inativo</Badge>}
        {state.subscribed && <Badge tone="accent">assinante</Badge>}
      </div>
      <p className="mt-1 break-all text-[13px] text-ink3">{user.email}</p>
      <p className="mt-1 text-[12px] text-ink3">{user.lastLogin ? `último login ${formatSaoPaulo(user.lastLogin)}` : "nunca entrou"}</p>

      <dl className="mt-3">
        <Line label="Plano">
          <span className={cn("tabular-nums", TONE_TEXT[access.tone])}>{access.title}</span>
          <span className="block text-[12px] text-ink3">{access.note}</span>
          {user.subscriptionStatus && user.subscriptionStatus !== "authorized" && (
            <span className="block text-[12px] text-ink3">
              Mercado Pago: {user.subscriptionStatus === "pending" ? "link criado, sem pagamento" : user.subscriptionStatus === "paused" ? "pausada" : "cancelada"}
            </span>
          )}
        </Line>
        <Line label="Papel">
          {/* A própria conta vem travada: o servidor recusa o auto-rebaixamento. */}
          <Segmented label="Papel" value={String(user.roleId)} options={ROLE_CHOICES} disabled={isMe || pending} onChange={(v) => actions.changeRole(user, Number(v))} />
        </Line>
        <Line label="Telegram">
          {user.hasTelegram ? (
            <>
              vinculado em {shortDay(user.telegramLinkedAt)}
              <button type="button" disabled={pending} onClick={() => actions.unlinkTelegram(user)} className="block w-full text-right text-[12px] text-danger hover:underline">Desvincular</button>
            </>
          ) : (
            <span className="text-ink3">não vinculado</span>
          )}
        </Line>
        <Line label="Grupo Tips">
          {state.inGroup ? (
            <span className={cn(state.groupAction === "remove" && "text-danger")}>{state.groupAction === "remove" ? "dentro, sem acesso" : "dentro"}</span>
          ) : (
            <>
              <span className="text-ink3">{state.groupAction === "invite" ? "fora, convite não saiu" : "fora"}</span>
              {state.groupAction === "invite" && (
                <button type="button" disabled={pending} onClick={() => actions.tipsGroup(user, "invite")} className={cn(link, "block w-full text-right")}>Convidar</button>
              )}
            </>
          )}
        </Line>
        <Line label="Apostas"><span className="tabular-nums">{formatInt(user.betCount)}</span></Line>
      </dl>

      {state.locked && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-md bg-danger/10 px-3 py-2.5 text-[12px] text-danger">
          <span className="flex items-center gap-2"><LockSimple size={13} /> Login bloqueado até {formatSaoPaulo(user.lockedUntil)} ({user.failedLoginAttempts} tentativas)</span>
          <button type="button" disabled={pending} onClick={() => actions.unlock(user)} className="shrink-0 font-semibold hover:underline">Desbloquear</button>
        </div>
      )}

      {/* A própria conta não tem prazo: o servidor recusa, então nem oferece. */}
      {!isMe && (
        <div className="mt-4">
          <p className="mb-2 text-[12px] text-ink3">Liberar Pro</p>
          <div className="grid grid-cols-3 gap-2">
            <button type="button" disabled={pending} onClick={() => actions.extend(user, 30)} className={cn(DK_SECONDARY, "px-0")}>+ 30 dias</button>
            <button type="button" disabled={pending} onClick={() => actions.extend(user, 90)} className={cn(DK_SECONDARY, "px-0")}>+ 90 dias</button>
            <button type="button" disabled={pending || !user.accessUntil} onClick={() => actions.setAccess(user, null)} className={cn(DK_SECONDARY, "px-0")}>Sem prazo</button>
          </div>
          {date === null ? (
            <button type="button" onClick={() => setDate(user.accessUntil ? toSaoPauloInput(user.accessUntil) : "")} className={cn(link, "mt-2")}>Outra data</button>
          ) : (
            <div className="mt-2 flex flex-col gap-2 rounded-md border border-line p-3">
              <label className="flex flex-col gap-1.5 text-[12px] text-ink2">
                Vence em (horário de Brasília)
                <input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} className="h-9 rounded-md border border-line bg-background px-2 text-[13px] outline-none focus:border-accent" />
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setDate(null)} className={DK_SECONDARY}>Cancelar</button>
                <button type="button" disabled={pending || !date} onClick={() => { actions.setAccess(user, fromSaoPauloInput(date)); setDate(null); }} className={DK_SECONDARY}>Salvar data</button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mt-5 grid grid-cols-2 gap-2">
        <button type="button" disabled={state.groupAction !== "remove" || pending} onClick={() => actions.tipsGroup(user, "remove")} title={state.groupAction !== "remove" ? "Só sai do grupo quem está sem acesso" : undefined} className={cn(DK_SECONDARY, "w-full")}>
          <SignOut size={14} /> Tirar do grupo
        </button>
        {state.active ? (
          <button type="button" disabled={isMe || pending} title={isMe ? "Você não pode desativar a própria conta" : undefined} onClick={() => actions.toggleActive(user)} className={cn(DK_SECONDARY, "w-full")}>
            <Prohibit size={14} /> Desativar
          </button>
        ) : (
          <button type="button" disabled={pending} onClick={() => actions.toggleActive(user)} className={cn(DK_SECONDARY, "w-full text-accent-text")}>
            <ArrowCounterClockwise size={14} /> Reativar
          </button>
        )}
      </div>
    </div>
  );
}

export function UsersDesktop({ view }: { view: AdminUsersView }) {
  const wide = useWide();
  const { isPending, isError, refetch, visible, panel, actions } = view;
  const opened = view.selected ?? null;
  const shown = opened ?? (wide ? visible[0] ?? null : null);
  const n = view.secondaryCount;

  return (
    <AdminLayout
      actions={
        <>
          <label className={cn(DK_CONTROL, "w-[220px] cursor-text focus-within:border-accent hover:bg-transparent")}>
            <MagnifyingGlass size={14} className="shrink-0 text-ink3" />
            <input value={view.search} onChange={(e) => view.setSearch(e.target.value)} placeholder="Nome ou e-mail" aria-label="Buscar usuário ou e-mail" className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink3" />
          </label>
          <Popover>
            <PopoverTrigger className={cn(DK_CONTROL, n > 0 && "border-accent")}>
              <SlidersHorizontal size={14} /> {n ? `Filtros · ${n}` : "Filtros"}
            </PopoverTrigger>
            <PopoverContent align="end" className="w-[440px] rounded-xl p-0">
              <div className="flex flex-col gap-3.5 px-4 pb-1.5 pt-3.5">
                <UserFilterGroups filters={view.filters} onChange={view.setFilters} />
              </div>
              <div className="mt-2.5 flex items-center justify-between border-t border-line px-4 py-2.5 text-[12px] text-ink3">
                <span>{visible.length} de {view.rows.length} usuários</span>
                <button type="button" onClick={view.clearFilters} className="text-accent-text hover:underline">Limpar</button>
              </div>
            </PopoverContent>
          </Popover>
        </>
      }
    >
      {view.problems && view.tab !== "problems" && (
        <div className="flex h-11 items-center gap-2.5 rounded-xl bg-danger/10 px-4">
          <WarningCircle size={16} className="shrink-0 text-danger" />
          <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{view.problems}</span>
          <button type="button" onClick={() => view.setTab("problems")} className="shrink-0 text-[13px] font-medium text-danger hover:underline">Ver quem são</button>
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <AdminCard label="Usuários">
          <Chips label="Recorte" value={view.tab} onChange={view.setTab} options={view.tabs.map((t) => ({ value: t.id, label: t.label, count: isPending ? undefined : t.count }))} />
          <div className={cn(GRID, "h-9 border-b border-line text-[12px] text-ink3")}>
            <span>Usuário</span>
            <span>Acesso</span>
            <span>Telegram</span>
            <span className="text-right">Apostas</span>
          </div>
          {isPending ? (
            <AdminRowsSkeleton rows={7} height="h-[58px]" />
          ) : isError ? (
            <DeskError bare onRetry={() => void refetch()} />
          ) : visible.length === 0 ? (
            <DeskState bare icon={<Users size={22} />} title="Nenhum usuário encontrado" description="Nada bate com a busca e os filtros atuais." action={<button type="button" onClick={view.clearAll} className={DK_SECONDARY}>Limpar busca e filtros</button>} />
          ) : (
            <ul>
              {visible.map(({ user, state }) => {
                const access = accessLabel(user, state);
                const active = shown?.user.id === user.id;
                return (
                  <li key={user.id} className="border-t border-line first:border-t-0">
                    <button type="button" aria-current={active || undefined} onClick={() => panel.open(user.id)} className={cn(GRID, "min-h-[58px] w-full py-2 text-left", active ? "bg-soft" : "hover:bg-surface2/60")}>
                      <span className="min-w-0">
                        <span className="flex items-center gap-2">
                          <span className={cn("truncate text-[14px] font-medium", !state.active && "text-ink3")}>{displayName(user)}</span>
                          {user.roleId === 1 && <Badge tone="accent">Admin</Badge>}
                          {!state.active && <Badge>Inativo</Badge>}
                          {state.locked && <Badge tone="warn">bloqueado</Badge>}
                        </span>
                        <span className="block truncate text-[12px] text-ink3">{user.email}</span>
                      </span>
                      <span className={cn("truncate text-[13px] tabular-nums", TONE_TEXT[access.tone])}>{access.label}</span>
                      <span className={cn("truncate text-[13px]", user.hasTelegram ? "text-ink3" : "text-warning")}>{user.hasTelegram ? "vinculado" : "falta vincular"}</span>
                      <span className="text-right text-[14px] tabular-nums">{formatInt(user.betCount)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </AdminCard>

        {wide && !isError && (isPending || shown) && (
          <aside className={cn(DK_CARD, "sticky top-6 max-h-[calc(100dvh-48px)] overflow-y-auto")} aria-label="Detalhe do usuário">
            {shown ? (
              <Panel key={shown.user.id} row={shown} actions={actions} />
            ) : (
              <div className="space-y-4 p-6" aria-hidden="true">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-44" />
                {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-8 w-full" delay={i * 60} />)}
                <Skeleton className="h-[34px] w-full rounded-md" delay={300} />
              </div>
            )}
          </aside>
        )}
      </div>

      {!wide && opened && (
        <DeskModal open onClose={panel.close} title="Usuário" className="max-w-[400px]">
          <div className="max-h-[75dvh] overflow-y-auto">
            <Panel key={opened.user.id} row={opened} actions={actions} />
          </div>
        </DeskModal>
      )}
    </AdminLayout>
  );
}
