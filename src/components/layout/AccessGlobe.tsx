import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowClockwise,
  Check,
  CheckCircle,
  Globe,
  Info,
  ShieldCheck,
  ShieldSlash,
  Wallet,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { getAccess, type AccessCheck } from "@/api/routes/get-access";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { BottomSheet } from "@/components/apostas/BottomSheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

const ACCESS_KEY = ["access-check"] as const;

const flag = (cc: string) => String.fromCodePoint(...[...cc].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
const countryName = (cc: string) => {
  try {
    return new Intl.DisplayNames(["pt-BR"], { type: "region" }).of(cc) ?? cc;
  } catch {
    return cc;
  }
};

type Line = { ok: boolean | null; title: string; sub: string; icon: React.ElementType };

function linesOf(a: AccessCheck): Line[] {
  const place = a.country ? `${flag(a.country)} ${countryName(a.country)}` : "País não detectado";
  const ip = a.ip ? ` · IP ${a.ip}` : "";
  return [
    a.vpnOn === false
      ? { ok: false, title: "VPN desligada", sub: `${place} · casas offshore bloqueiam`, icon: ShieldSlash }
      : a.vpnOn
        ? { ok: true, title: "VPN ligada", sub: `${place}${ip}`, icon: ShieldCheck }
        : { ok: null, title: "VPN", sub: "Não deu pra detectar o país", icon: ShieldCheck },
    a.hasCrypto
      ? { ok: true, title: "Cripto", sub: "Marcado no perfil · USDT / BTC", icon: Wallet }
      : { ok: false, title: "Sem cripto", sub: "Casas só-cripto ficam de fora", icon: Wallet },
  ];
}

/** Verde só com tudo OK; vermelho se falta algo; neutro carregando. */
function statusOf(a: AccessCheck | undefined): "ok" | "bad" | null {
  if (!a) return null;
  return a.vpnOn !== false && a.hasCrypto ? "ok" : "bad";
}

function summaryOf(a: AccessCheck): { ok: boolean; text: string } {
  if (!a.offshoreTotal) return { ok: true, text: "Nenhuma casa offshore cadastrada" };
  if (a.vpnOn === false) return { ok: false, text: "Ligue a VPN pra acessar as casas de fora" };
  if (a.blocked && a.missing.length) {
    return { ok: false, text: `Falta ${a.missing.join(" e ")} pra ${a.blocked} casa${a.blocked > 1 ? "s" : ""}` };
  }
  return { ok: true, text: `Pode acessar ${a.accessible} de ${a.offshoreTotal} casas` };
}

function AccessBody({ data, loading, error, onRefresh, onNavigate }: {
  data?: AccessCheck;
  loading: boolean;
  error: boolean;
  onRefresh: () => void;
  onNavigate: () => void;
}) {
  return (
    <div className="flex flex-col">
      {error && !data ? (
        <p className="px-4 py-6 text-sm text-muted">Não foi possível verificar agora.</p>
      ) : !data ? (
        <div className="flex flex-col gap-2 p-4">
          <div className="h-12 rounded-lg bg-foreground/5 animate-pulse" />
          <div className="h-12 rounded-lg bg-foreground/5 animate-pulse" />
        </div>
      ) : (
        <>
          {linesOf(data).map(({ ok, title, sub, icon: Icon }) => (
            <div key={title} className="flex items-center gap-3 border-b border-border px-4 py-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-foreground/[0.06] text-muted">
                <Icon size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{title}</p>
                <p className="truncate text-xs text-muted">{sub}</p>
              </div>
              {ok !== null && (
                <span
                  className={cn(
                    "flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold",
                    ok ? "bg-success/15 text-success" : "bg-danger/15 text-danger",
                  )}
                >
                  {ok ? <Check size={12} weight="bold" /> : <X size={12} weight="bold" />}
                  {ok ? "OK" : "Falta"}
                </span>
              )}
            </div>
          ))}
          <div className="px-4 pt-3">
            {(() => {
              const s = summaryOf(data);
              return (
                <div
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-3 py-2.5 text-[13px] font-semibold",
                    s.ok ? "bg-success/15 text-success" : "bg-danger/15 text-danger",
                  )}
                >
                  {s.ok ? <CheckCircle size={17} weight="fill" /> : <WarningCircle size={17} weight="fill" />}
                  {s.text}
                </div>
              );
            })()}
          </div>
        </>
      )}
      <p className="flex gap-2 px-4 pt-3 text-xs leading-snug text-muted">
        <Info size={14} className="mt-px shrink-0" />
        Abra o Trackton no mesmo navegador/aparelho das bets: o verificador enxerga o IP de onde ele está aberto.
      </p>
      <div className="mt-3 flex items-center justify-between border-t border-border bg-foreground/[0.02] px-4 py-2.5 text-xs">
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center gap-1.5 text-muted hover:text-foreground disabled:opacity-60"
        >
          <ArrowClockwise size={13} className={cn(loading && "animate-spin")} /> Verificar de novo
        </button>
        <div className="flex gap-3">
          <Link to="/houses" onClick={onNavigate} className="font-semibold text-accent-text">Ver casas</Link>
          <Link to="/profile#house-access-title" onClick={onNavigate} className="text-muted hover:text-foreground">
            Editar no perfil
          </Link>
        </div>
      </div>
    </div>
  );
}

/**
 * Botão do globo (canto superior direito de toda tela): VPN pelo país do IP +
 * cripto do perfil. Só consulta ao abrir — o IP pode mudar a qualquer hora,
 * então não serve cache velho.
 */
export function AccessGlobe() {
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();
  const q = useQuery({ queryKey: ACCESS_KEY, queryFn: getAccess, staleTime: 60_000, retry: 1 });
  const status = statusOf(q.data);

  const change = (v: boolean) => {
    setOpen(v);
    if (v) void q.refetch();
  };

  const body = (
    <AccessBody
      data={q.data}
      loading={q.isFetching}
      error={q.isError}
      onRefresh={() => void q.refetch()}
      onNavigate={() => setOpen(false)}
    />
  );

  const trigger = (
    <button
      type="button"
      aria-label="Verificador de acesso: VPN e cripto"
      onClick={isMobile ? () => change(true) : undefined}
      className={cn(
        // Celular: ícone solto no topo, como busca e filtros. O ponto diz o estado.
        "relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-zinc-200 transition-colors hover:bg-foreground/5 sm:h-9 sm:w-9 sm:rounded-lg sm:border sm:bg-card sm:text-foreground",
        status === "ok" ? "sm:border-accent/60" : "sm:border-border",
      )}
    >
      <Globe size={isMobile ? 24 : 18} />
      {status && (
        <span
          className={cn(
            "absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full ring-2 ring-background sm:-right-0.5 sm:-top-0.5",
            status === "ok" ? "bg-success" : "bg-danger",
          )}
        />
      )}
    </button>
  );

  if (isMobile) {
    return (
      <>
        {trigger}
        <BottomSheet open={open} onOpenChange={setOpen} title="Acesso às casas">
          <div className="-mx-5 pb-2">{body}</div>
        </BottomSheet>
      </>
    );
  }

  return (
    <Popover open={open} onOpenChange={change}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-80 overflow-hidden p-0">
        <p className="border-b border-border px-4 py-3 text-sm font-bold">Acesso às casas</p>
        {body}
      </PopoverContent>
    </Popover>
  );
}
