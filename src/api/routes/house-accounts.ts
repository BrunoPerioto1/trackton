import { api } from '../apiClient';

/** Uma conta do usuário numa casa (múltiplas contas). */
export interface HouseAccountDto {
  id: number;
  houseId: number;
  name: string;
  /** false = pausada (a casa limitou): fica fora da soma do limite. */
  isActive: boolean;
  createdAt: string;
}

// GET /house/accounts
export async function getHouseAccounts() {
  const response = await api.houses.get<HouseAccountDto[]>('/accounts');
  return response.data;
}

// POST /house/accounts — sem nome, a API chama de "Conta N".
export async function createHouseAccount(houseId: number, name?: string) {
  const response = await api.houses.post<HouseAccountDto>('/accounts', { houseId, ...(name ? { name } : {}) });
  return response.data;
}

// PATCH /house/accounts/:id
export async function updateHouseAccount(id: number, changes: { name?: string; isActive?: boolean }) {
  const response = await api.houses.patch<HouseAccountDto>(`/accounts/${id}`, changes);
  return response.data;
}

// DELETE /house/accounts/:id
export async function deleteHouseAccount(id: number) {
  await api.houses.delete(`/accounts/${id}`);
}
