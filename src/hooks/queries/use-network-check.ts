import { useQuery } from "@tanstack/react-query";
import { getNetworkCheck } from "@/api/routes/get-houses";

/**
 * Verificador de VPN: pergunta à API de que país a conexão está saindo.
 * Só roda quando a tela tem casa que pede VPN (`enabled`). Diferente do
 * resto do app, refaz ao voltar pra aba: o caso típico é sair, ligar a VPN
 * e voltar — o selo tem que mudar sem recarregar a página.
 *
 * status: "on" (saída fora do BR), "off" (saída pelo BR), "unknown" (sem
 * resposta, erro ou rodando fora da Vercel), "checking".
 */
export type VpnStatus = "on" | "off" | "unknown" | "checking";

export function useNetworkCheck(enabled = true) {
  const query = useQuery({
    queryKey: ["network-check"],
    queryFn: getNetworkCheck,
    enabled,
    staleTime: 30 * 1000,
    refetchOnWindowFocus: true,
    retry: false,
  });

  const status: VpnStatus = query.isFetching && !query.data
    ? "checking"
    : query.data?.abroad === true
      ? "on"
      : query.data?.abroad === false
        ? "off"
        : "unknown";

  return { status, country: query.data?.country ?? null, recheck: query.refetch, isFetching: query.isFetching };
}
