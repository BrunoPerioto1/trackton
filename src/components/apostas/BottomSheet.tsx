import * as React from "react";
import { Drawer as DrawerPrimitive } from "vaul";
import { CaretLeft, X } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { useKeyboardInset } from "@/hooks/use-keyboard-inset";

interface BottomSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Sheets empilhados (aberto de dentro de outro sheet) usam Drawer.NestedRoot
  // do vaul — preserva o sheet pai aberto por baixo, sem perder o rascunho.
  nested?: boolean;
  title: React.ReactNode;
  // Linha de contexto embaixo do título ("2.75 · R$ 26,80 · OddsTurbo").
  subtitle?: React.ReactNode;
  // Folha empilhada (Status, Casa, Período dentro dos filtros): seta à
  // esquerda do título, que volta pra folha de baixo.
  onBack?: () => void;
  titleExtra?: React.ReactNode;
  // Ação de texto à direita do cabeçalho, antes do X (o "Limpar" dos filtros).
  action?: React.ReactNode;
  // Faixa fixa logo abaixo do titulo, FORA da area rolavel — pra busca/filtro
  // que precisa ficar parado enquanto a lista rola por baixo.
  subHeader?: React.ReactNode;
  footer?: React.ReactNode;
  // Esconde o X do cabeçalho: pra sheets onde fechar é decisão (o rodapé tem
  // as saídas explícitas) e o X vira um jeito ambíguo de sair. Arrastar o
  // handle pra baixo continua fechando.
  hideClose?: boolean;
  children: React.ReactNode;
  contentClassName?: string;
}

export function BottomSheet({
  open,
  onOpenChange,
  nested = false,
  title,
  subtitle,
  onBack,
  titleExtra,
  action,
  subHeader,
  footer,
  hideClose = false,
  children,
  contentClassName,
}: BottomSheetProps) {
  const Root = nested ? DrawerPrimitive.NestedRoot : DrawerPrimitive.Root;
  // Levanta a sheet acima do teclado. Sem isso ela fica ancorada no fundo do
  // layout viewport, que no iOS nao encolhe — o teclado cobria o campo em foco
  // e o resultado da busca. Nao usa `transform` de proposito: o vaul controla o
  // transform do Content pro gesto de arrastar, e mexer nele brigaria com ele.
  const keyboard = useKeyboardInset();

  return (
    // handleOnly: sem isso o vaul trata o conteúdo inteiro como área de
    // arrastar-pra-fechar, e no touch isso "come" o tap do botão de fechar
    // (e de qualquer outro controle perto do topo). Com handleOnly, só o
    // <Drawer.Handle> abaixo dispara o gesto de arrastar.
    // repositionInputs desligado: o vaul tenta reposicionar o drawer via JS
    // (bottom/height inline) quando um input recebe foco, mas isso conflita
    // com o max-h-[88dvh] abaixo — o resultado era o teclado abrindo e o
    // sheet "rasgando" do rodapé, com uma área preta enorme no meio. Como o
    // corpo do sheet já é rolável (overflow-y-auto), o scroll nativo do
    // browser já resolve o input saindo de trás do teclado sem essa lógica.
    <Root open={open} onOpenChange={onOpenChange} shouldScaleBackground={!nested} handleOnly repositionInputs={false}>
      <DrawerPrimitive.Portal>
        <DrawerPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60" />
        <DrawerPrimitive.Content
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 flex max-h-[88dvh] flex-col rounded-t-[24px] border-t border-foreground/10 bg-card outline-none",
            contentClassName
          )}
          style={
            keyboard.inset
              ? {
                  bottom: keyboard.inset,
                  // Em px medidos, não em dvh: no iOS o `dvh` ignora o teclado,
                  // então o teto de 88dvh não limitava nada e o sheet crescia
                  // pra cima até o título sair pela borda de cima da tela.
                  maxHeight: Math.round(keyboard.viewportHeight * 0.92),
                }
              : undefined
          }
        >
          <DrawerPrimitive.Handle className="mx-auto mt-2.5 h-1 w-9 shrink-0 rounded-full bg-foreground/20" />

          <div className={cn("flex shrink-0 items-start justify-between gap-2 pr-2 pb-4 pt-4", onBack ? "pl-1" : "pl-5")}>
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Voltar"
                className="-my-2 flex h-11 w-10 shrink-0 items-center justify-center text-zinc-300 hover:text-foreground"
              >
                <CaretLeft size={20} />
              </button>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <DrawerPrimitive.Title className="text-xl font-semibold leading-tight tracking-tight truncate">
                  {title}
                </DrawerPrimitive.Title>
                {titleExtra}
              </div>
              {subtitle && <div className="mt-1 text-sm text-zinc-400">{subtitle}</div>}
            </div>
            <div className="-my-2 flex items-center shrink-0">
              {action}
              {!hideClose && (
                <DrawerPrimitive.Close
                  onClick={() => onOpenChange(false)}
                  aria-label="Fechar"
                  className="h-11 w-11 -mr-1 flex items-center justify-center text-zinc-400 hover:text-foreground shrink-0"
                >
                  <X size={20} />
                </DrawerPrimitive.Close>
              )}
            </div>
          </div>

          {subHeader && <div className="shrink-0 px-5 pb-2">{subHeader}</div>}

          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain scroll-pb-16 px-5">{children}</div>

          {footer && (
            <div
              className="shrink-0 px-5 pt-3 bg-card"
              style={{ paddingBottom: "calc(12px + env(safe-area-inset-bottom))" }}
            >
              {footer}
            </div>
          )}
        </DrawerPrimitive.Content>
      </DrawerPrimitive.Portal>
    </Root>
  );
}
