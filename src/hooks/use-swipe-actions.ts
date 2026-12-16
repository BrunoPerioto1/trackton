import { useRef, useState, type RefObject, type TouchEvent } from "react";
import { tapHaptic } from "@/lib/haptics";

// Quanto o card precisa andar pro gesto valer. Menos que isso volta pro lugar.
const SWIPE_TRIGGER = 96;

export type SwipeDirection = -1 | 0 | 1;

/**
 * Deslizar um card pro lado (Tips e Apostas): → `onRight`, ← `onLeft`.
 *
 * O gesto só vira deslize quando anda mais de lado que pra baixo: rolar a lista
 * continua livre (o card precisa de `touch-pan-y`). O card anda direto pelo DOM:
 * estado a cada pixel re-renderizava o card inteiro no meio do gesto e travava
 * no celular. Estado só muda com a direção.
 */
export function useSwipeActions<T extends HTMLElement>({
  cardRef,
  enabled,
  onRight,
  onLeft,
}: {
  cardRef: RefObject<T>;
  enabled: boolean;
  onRight: () => void;
  onLeft: () => void;
}) {
  const drag = useRef<{ x: number; y: number; horizontal: boolean | null; dx: number } | null>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const [dir, setDir] = useState<SwipeDirection>(0);

  const moveCard = (dx: number, animate: boolean) => {
    const el = cardRef.current;
    if (!el) return;
    // "none" e não vazio: a linha de Apostas tem transição própria (`.press`) e
    // ficaria correndo atrás do dedo.
    el.style.transition = animate ? "transform 200ms var(--ease-out-soft)" : "none";
    el.style.transform = dx ? `translateX(${dx}px)` : "";
    if (labelRef.current) labelRef.current.style.opacity = Math.abs(dx) < 40 ? "0.5" : "1";
  };

  const onTouchStart = (e: TouchEvent) => {
    drag.current = enabled ? { x: e.touches[0].clientX, y: e.touches[0].clientY, horizontal: null, dx: 0 } : null;
  };

  const onTouchMove = (e: TouchEvent) => {
    const d = drag.current;
    // `enabled` cai no meio do toque quando o toque longo abre a seleção.
    if (!d || !enabled) return;
    const mx = e.touches[0].clientX - d.x;
    const my = e.touches[0].clientY - d.y;
    if (d.horizontal === null && (Math.abs(mx) > 8 || Math.abs(my) > 8)) d.horizontal = Math.abs(mx) > Math.abs(my);
    if (!d.horizontal) return;
    d.dx = mx;
    moveCard(mx, false);
    setDir(mx > 0 ? 1 : mx < 0 ? -1 : 0);
  };

  /** Solta o card de volta no lugar; null se o toque não foi um deslize. */
  const release = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.horizontal) return null;
    moveCard(0, true);
    setDir(0);
    return d;
  };

  /** Devolve true se o toque foi um deslize: o click que vem depois não vale. */
  const onTouchEnd = () => {
    const d = release();
    if (!d) return false;
    if (d.dx > SWIPE_TRIGGER) {
      tapHaptic();
      onRight();
    } else if (d.dx < -SWIPE_TRIGGER) {
      tapHaptic();
      onLeft();
    }
    return true;
  };

  // O sistema interrompeu o toque (ligação, gesto do aparelho): a pessoa não
  // soltou o card, então nada dispara.
  const onTouchCancel = () => {
    release();
  };

  return { dir, labelRef, onTouchStart, onTouchMove, onTouchEnd, onTouchCancel };
}
