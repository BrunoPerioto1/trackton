import { apiClient } from "../apiClient";

/** GET /users/me/access — verificador do botão do globo. */
export type AccessCheck = {
  /** País do IP desta requisição ("NL"); null = não detectado. */
  country: string | null;
  /** IP mascarado ("185.107.x.x"). */
  ip: string | null;
  /** IP fora do Brasil; null = não deu pra saber. */
  vpnOn: boolean | null;
  hasCrypto: boolean;
  offshoreTotal: number;
  accessible: number;
  blocked: number;
  unknown: number;
  missing: Array<"VPN" | "Cripto">;
};

export async function getAccess(): Promise<AccessCheck> {
  const { data } = await apiClient().users.get<AccessCheck>("me/access");
  return data;
}
