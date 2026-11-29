import { useState, type MouseEvent } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useNetworkCheck } from "@/hooks/queries/use-network-check";
import { openHouseSite } from "@/lib/house-url";
import { houseDisplayName } from "@/lib/format";

type SiteHouse = { houseName: string; websiteUrl: string | null; requiresVpn?: boolean };

/**
 * Abrir o site de uma casa passando pelo verificador de VPN. Casa que pede
 * VPN com a conexão saindo pelo Brasil abre uma confirmação antes ("Ligue a
 * VPN"), com "Verificar de novo" pra quem acabou de ligar. Sem resposta do
 * verificador o site abre direto: melhor não travar o usuário por falta de
 * dado.
 *
 * `vpn` liga a consulta só quando a lista tem casa com VPN (`needsCheck`).
 * O `open` roda no clique (sem await antes do window.open), senão o
 * navegador trata como pop-up e bloqueia.
 */
export function useHouseSiteOpener(needsCheck: boolean) {
  const vpn = useNetworkCheck(needsCheck);
  const [blocked, setBlocked] = useState<SiteHouse | null>(null);

  const open = (house: SiteHouse, e?: MouseEvent) => {
    if (!house.websiteUrl) return;
    if (house.requiresVpn && vpn.status === "off") {
      e?.preventDefault();
      setBlocked(house);
      return;
    }
    // Link <a> abre sozinho; só o botão (sem evento) precisa do window.open.
    if (!e) openHouseSite(house.websiteUrl);
  };

  const recheck = async () => {
    const { data } = await vpn.recheck();
    // Ligou a VPN: fecha a confirmação; o usuário clica no site de novo
    // (abrir aqui, depois do await, cairia no bloqueio de pop-up).
    if (data?.abroad !== false) setBlocked(null);
  };

  const dialog = (
    <ConfirmDialog
      open={!!blocked}
      onOpenChange={(o) => !o && setBlocked(null)}
      title="Sua VPN parece desligada"
      description={
        <>
          {blocked ? houseDisplayName(blocked.houseName) : "Essa casa"} bloqueia acesso do Brasil, e sua conexão está saindo
          pelo Brasil. Ligue a VPN (no celular ou no computador) e verifique de novo.
        </>
      }
      confirmLabel="Abrir mesmo assim"
      onConfirm={() => {
        if (blocked?.websiteUrl) openHouseSite(blocked.websiteUrl);
        setBlocked(null);
      }}
      alternative={{ label: vpn.isFetching ? "Verificando…" : "Verificar de novo", onClick: () => void recheck() }}
    />
  );

  return { vpn, open, dialog };
}
