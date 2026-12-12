import { cn } from "@/lib/utils";

/**
 * Bloco de carregamento. A animação de shimmer mora na classe `.skeleton` do
 * index.css (que já respeita prefers-reduced-motion) — este componente só
 * existe pra parar de repetir `<div className="skeleton h-x w-y rounded" />`
 * e pra padronizar o `delay` em escada das listas.
 */
export function Skeleton({
  className,
  delay,
  style,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { delay?: number }) {
  return (
    <div
      className={cn("skeleton rounded", className)}
      style={delay ? { animationDelay: `${delay}ms`, ...style } : style}
      {...props}
    />
  );
}

/**
 * Campos de formulário (label curta + input alto), na geometria usada pelas
 * telas de perfil.
 */
export function FormSkeleton({ fields = 3 }: { fields?: number }) {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Carregando">
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="space-y-1.5">
          <Skeleton className="h-3.5 w-24" delay={i * 90} />
          <Skeleton className="h-12 w-full rounded-lg" delay={i * 90 + 40} />
        </div>
      ))}
    </div>
  );
}

/**
 * Card de lista do celular (Apostas, Conferência, Casas): linhas com título e
 * linha de apoio à esquerda e um valor à direita, na geometria das linhas reais.
 */
export function ListCardSkeleton({
  rows = 3,
  header = false,
  avatar = false,
  delay = 0,
}: {
  rows?: number;
  /** Cabeçalho do bloco (o jogo, em Apostas). */
  header?: boolean;
  /** Logo da casa à esquerda (Casas). */
  avatar?: boolean;
  delay?: number;
}) {
  return (
    <div className="overflow-hidden rounded-2xl bg-card">
      {header && (
        <div className="flex items-center justify-between gap-3 px-5 pb-1 pt-4">
          <Skeleton className="h-5 w-44" delay={delay} />
          <Skeleton className="h-4 w-10" delay={delay} />
        </div>
      )}
      <div className="divide-y divide-foreground/[0.06]">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className={cn("flex items-center gap-3.5 px-5", avatar ? "min-h-[76px] py-3" : "py-3.5")}>
            {avatar && <Skeleton className="h-12 w-12 shrink-0 rounded-xl" delay={delay + i * 60} />}
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-[18px] w-3/5" delay={delay + i * 60} />
              <Skeleton className="h-4 w-2/5" delay={delay + i * 60 + 30} />
            </div>
            <Skeleton className="h-5 w-16 shrink-0" delay={delay + i * 60} />
          </div>
        ))}
      </div>
    </div>
  );
}
