import type { VpnStatus } from "@/hooks/queries/use-network-check";

// "US" → "Estados Unidos". Intl em vez de tabela: cobre qualquer saída de VPN.
export function countryName(code: string | null): string {
  if (!code) return "";
  try {
    return new Intl.DisplayNames(["pt-BR"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

export function vpnStatusText(status: VpnStatus, country: string | null): string {
  if (status === "on") return `VPN ligada — conexão saindo por ${countryName(country)}`;
  if (status === "off") return "VPN desligada — conexão saindo pelo Brasil. Essa casa bloqueia acesso do Brasil.";
  if (status === "checking") return "Verificando a VPN…";
  return "Não deu pra verificar a VPN";
}
