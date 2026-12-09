// Ponte com o Telegram quando a tela abre como Mini App (botão ✏️ Editar da
// cópia da tip). O script oficial só é carregado nessa tela: o resto do site
// não precisa dele.

export interface TelegramWebApp {
  initData: string;
  colorScheme?: "light" | "dark";
  ready(): void;
  expand(): void;
  close(): void;
  HapticFeedback?: { notificationOccurred(type: "error" | "success" | "warning"): void };
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

const SCRIPT_URL = "https://telegram.org/js/telegram-web-app.js";

/** Carrega o telegram-web-app.js e devolve o WebApp (null se falhar). */
export function loadTelegramWebApp(): Promise<TelegramWebApp | null> {
  if (window.Telegram?.WebApp) return Promise.resolve(window.Telegram.WebApp);
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(window.Telegram?.WebApp ?? null);
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  });
}

/**
 * initData assinado pelo Telegram: é a credencial que a API confere. Sem o
 * script (bloqueado, rede ruim), o Telegram também o põe no hash da URL.
 */
export function telegramInitData(webApp: TelegramWebApp | null): string {
  if (webApp?.initData) return webApp.initData;
  const hash = new URLSearchParams(window.location.hash.slice(1));
  return hash.get("tgWebAppData") ?? "";
}
