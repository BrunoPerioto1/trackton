// Rotas do Mini App de edição da tip. Fora do `apiClient`: o interceptor de lá
// põe o Bearer do login no Authorization (e aqui ele leva o initData do
// Telegram) e manda pro /login num 401.

export interface TipWebAppView {
  tipId: number;
  text: string;
  house: string | null;
  odd: number | null;
  limit: number | null;
  houses: string[];
}

export interface TipWebAppChanges {
  odd?: number;
  limit?: number;
  house?: string;
}

const base = () => (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");

async function call<T>(path: string, initData: string, body?: unknown): Promise<T> {
  const response = await fetch(`${base()}/telegram/webapp/${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `tma ${initData}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = (data as { message?: string | string[] }).message;
    throw new Error(
      (Array.isArray(message) ? message.join(", ") : message) || "Não deu certo. Tente de novo.",
    );
  }
  return data as T;
}

export const getTipForEdit = (tipId: number, initData: string) =>
  call<TipWebAppView>(`tip/${tipId}`, initData);

export const editTip = (tipId: number, initData: string, changes: TipWebAppChanges) =>
  call<{ text: string; changed: boolean }>(`tip/${tipId}/edit`, initData, changes);
