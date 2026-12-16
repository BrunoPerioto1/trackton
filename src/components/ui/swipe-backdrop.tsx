import type { RefObject } from "react";
import { Check, X } from "@phosphor-icons/react";
import type { SwipeDirection } from "@/hooks/use-swipe-actions";
import { cn } from "@/lib/utils";

/** O que o deslize vai fazer, por trás do card: verde à direita, vermelho à esquerda. */
export function SwipeBackdrop({
  dir,
  labelRef,
  right,
  left,
}: {
  dir: SwipeDirection;
  labelRef: RefObject<HTMLSpanElement>;
  right: string;
  left: string;
}) {
  if (dir === 0) return null;
  return (
    <div
      aria-hidden="true"
      className={cn(
        "absolute inset-0 flex items-center px-8 text-white",
        dir > 0 ? "justify-start bg-success-solid" : "justify-end bg-danger-solid",
      )}
    >
      <span ref={labelRef} className="flex flex-col items-center gap-1 text-[15px] font-semibold opacity-50 transition-opacity">
        {dir > 0 ? <Check size={26} /> : <X size={26} />}
        {dir > 0 ? right : left}
      </span>
    </div>
  );
}
