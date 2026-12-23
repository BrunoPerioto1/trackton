// Peças visuais do desktop novo (design-desktop/LEIA-ME.md). Só classes; os
// componentes ficam no kit.tsx.
import { cn } from "@/lib/utils";

/** Card de primeiro nível: surface, borda de 1px, raio 12 e sombra curta. */
export const DK_CARD = "rounded-xl border border-line bg-surface shadow-dk";

/** Filtro ou botão do topo: 34px, texto 13, raio 8. */
export const DK_CONTROL = cn(
  "inline-flex h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-line px-2 text-[13px] xl:px-3 text-foreground",
  "transition-colors hover:bg-surface2/60 disabled:pointer-events-none disabled:opacity-50",
);

/** Ação principal do topo ("Nova aposta"). */
export const DK_PRIMARY = cn(
  "inline-flex h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-accent px-2 text-[13px] xl:px-3 font-medium text-white",
  "transition-colors hover:bg-accent/90 disabled:pointer-events-none disabled:opacity-50",
);

/** Botão secundário cheio (Cancelar, Editar, Tentar de novo). */
export const DK_SECONDARY = cn(
  "inline-flex h-[34px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-surface2 px-3.5 text-[13px] font-medium text-foreground",
  "transition-[filter] hover:brightness-125 disabled:pointer-events-none disabled:opacity-50",
);
