import type { VpnStatus } from "@/hooks/queries/use-network-check";
import { vpnStatusText } from "@/lib/vpn";
import { cn } from "@/lib/utils";

const badge =
  "inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-px text-[10px] font-semibold leading-4 ring-1 ring-inset normal-case tracking-normal";

const VPN_STYLE: Record<VpnStatus, { cls: string; dot: string }> = {
  on: { cls: "bg-success/10 text-success ring-success/25", dot: "bg-success" },
  off: { cls: "bg-warning/10 text-warning ring-warning/25", dot: "bg-warning" },
  unknown: { cls: "bg-foreground/[0.05] text-zinc-400 ring-foreground/10", dot: "bg-zinc-500" },
  checking: { cls: "bg-foreground/[0.05] text-zinc-400 ring-foreground/10", dot: "bg-zinc-500 animate-pulse" },
};

/**
 * Selos ao lado do nome da casa: "VPN" (com a cor do verificador: verde
 * ligada, amarelo desligada) e "cripto". Casa sem nenhum dos dois não ganha
 * selo.
 */
export function HouseFlagBadges({
  requiresVpn,
  acceptsCrypto,
  vpn,
}: {
  requiresVpn?: boolean;
  acceptsCrypto?: boolean;
  vpn?: { status: VpnStatus; country: string | null };
}) {
  if (!requiresVpn && !acceptsCrypto) return null;
  const style = VPN_STYLE[vpn?.status ?? "unknown"];
  return (
    <>
      {requiresVpn && (
        <span className={cn(badge, style.cls)} title={vpn ? vpnStatusText(vpn.status, vpn.country) : "Site só abre com VPN"}>
          <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} />
          VPN{vpn?.status === "on" ? " ✓" : vpn?.status === "off" ? " off" : ""}
        </span>
      )}
      {acceptsCrypto && (
        <span className={cn(badge, "bg-accent/10 text-accent-text ring-accent/25")} title="Aceita depósito e saque em cripto">
          cripto
        </span>
      )}
    </>
  );
}
