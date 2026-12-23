import { useSyncExternalStore } from "react";

// Abaixo disso não sobra largura pro painel de 360px: o detalhe vira janela.
const WIDE = "(min-width: 1280px)";

export function useWide() {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia(WIDE);
      query.addEventListener("change", notify);
      return () => query.removeEventListener("change", notify);
    },
    () => window.matchMedia(WIDE).matches,
  );
}
