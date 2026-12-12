import { useTheme } from "next-themes"
import { Toaster as Sonner } from "sonner"
import { useIsMobile } from "@/hooks/use-mobile"

type ToasterProps = React.ComponentProps<typeof Sonner>

// Motor de empilhamento/posicionamento/swipe/timers do sonner reaproveitado
// pelo sistema de action-toast (src/lib/action-toast.tsx) — o conteúdo visual
// de cada toast é 100% custom via toast.custom(), então aqui só configuramos
// unstyled + layout. Ver index.css para o ajuste fino de opacidade da pilha.
const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()
  const isMobile = useIsMobile()

  // No celular quem mostra é o MobileToaster (src/lib/action-toast.tsx).
  if (isMobile) return null

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      position="bottom-right"
      visibleToasts={3}
      gap={10}
      offset={24}
      toastOptions={{ unstyled: true }}
      {...props}
    />
  )
}

export { Toaster }
