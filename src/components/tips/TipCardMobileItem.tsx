import { useRef, useState, type TouchEvent } from "react";
import { Calculator, Check, Info, X } from "@phosphor-icons/react";
import { BottomSheet } from "@/components/apostas/BottomSheet";
import { CheckBox } from "@/components/ui/sheet-parts";
import { cn } from "@/lib/utils";
import { stagger } from "@/lib/motion";
import { tapHaptic } from "@/lib/haptics";
import { formatMoney, formatOdd, houseDisplayName } from "@/lib/format";
import { parseFairOdd } from "@/lib/odd-calc";
import { useLongPress } from "@/hooks/apostas/use-long-press";
import type { TipItem } from "@/api/routes/get-tips";
import { TipCard } from "./TipCard";
import { TipMessageSheet } from "./TipMessageSheet";
import { TipOddCalcSheet } from "./TipOddCalcSheet";

/** Valores que o "Odd mudou?" leva pro planilhar (stake e odd de agora). */
export type TipPlanilharInitial = { stake: number | null; odd: number };

// Quanto o card precisa andar pro gesto valer. Menos que isso volta pro lugar.
const SWIPE_TRIGGER = 96;

/** Tudo o que saiu do card mora aqui, com uma linha dizendo o que cada ação faz. */
function TipActionsSheet({
  tip,
  open,
  onOpenChange,
  onApostei,
  onCaiu,
  onOddMudou,
  onDetalhes,
}: {
  tip: TipItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApostei: () => void;
  onCaiu: () => void;
  onOddMudou?: () => void;
  onDetalhes: () => void;
}) {
  const subtitle = [
    tip.odd !== null ? formatOdd(tip.odd, { decimals: 2 }) : null,
    tip.recommendedStake !== null ? formatMoney(tip.recommendedStake) : null,
    tip.house ? houseDisplayName(tip.house) : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const rows = [
    { icon: Check, title: "Apostei", hint: "Abre a confirmação de valor, odd e casa", tone: "text-success", onClick: onApostei },
    { icon: X, title: "Caiu", hint: "Tira a tip da lista", tone: "text-danger", onClick: onCaiu },
    ...(onOddMudou ? [{ icon: Calculator, title: "Odd mudou?", hint: "Confere se ainda vale apostar", tone: "", onClick: onOddMudou }] : []),
    { icon: Info, title: "Detalhes da tip", hint: "Mensagem original e horário do jogo", tone: "", onClick: onDetalhes },
  ];
  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} hideClose title={tip.game ?? "Tip"} subtitle={<span className="tabular-nums">{subtitle}</span>}>
      <div className="mb-4 overflow-hidden rounded-2xl bg-foreground/[0.045] divide-y divide-foreground/[0.06]">
        {rows.map(({ icon: Icon, title, hint, tone, onClick }) => (
          <button key={title} type="button" onClick={onClick} className="press flex w-full items-center gap-4 px-4 py-3.5 text-left">
            <Icon size={24} className={cn("shrink-0", tone || "text-zinc-300")} />
            <span className="min-w-0">
              <span className={cn("block text-[17px] font-semibold", tone || "text-foreground")}>{title}</span>
              <span className="block text-sm text-zinc-400">{hint}</span>
            </span>
          </button>
        ))}
      </div>
    </BottomSheet>
  );
}

// Toque longo entra no modo de seleção já com esta tip marcada; dentro do
// modo, toque simples marca/desmarca. Deslizar: → Apostei, ← Caiu.
export function TipCardMobileItem({
  tip,
  canSelect,
  selectionMode,
  checked,
  onToggle,
  onPlanilhar,
  onDismiss,
  onUndismiss,
  onOpenBet,
  now,
  index = 0,
}: {
  tip: TipItem;
  canSelect: boolean;
  selectionMode: boolean;
  checked: boolean;
  onToggle: () => void;
  onPlanilhar: (initial?: TipPlanilharInitial) => void;
  /** Caiu, já com o Desfazer no aviso. */
  onDismiss: () => void;
  onUndismiss: () => void;
  onOpenBet?: () => void;
  now?: Date;
  /** Posição na lista: degrau da entrada em cascata. */
  index?: number;
}) {
  // O click que o navegador solta ao fim do toque longo desmarcaria na hora a
  // tip que acabou de ser marcada.
  const ignoreNextClick = useRef(false);
  const longPress = useLongPress(() => {
    if (!canSelect || selectionMode) return;
    tapHaptic();
    ignoreNextClick.current = true;
    onToggle();
  });

  const [sheet, setSheet] = useState<"menu" | "message" | "calc" | null>(null);
  // Cada folha só monta na primeira vez que abre e fica montada (pra animar o
  // fechar). Com até 200 tips, duas folhas do vaul fechadas por card eram
  // centenas de drawers vivos e deixavam a tela pesada.
  const opened = useRef(new Set<string>());
  if (sheet) opened.current.add(sheet);
  const fair = parseFairOdd(tip.calcLink);
  const pending = tip.status === "pending";
  const canCalc = pending && fair !== null;

  // Deslizar só na fila pendente e fora do modo de seleção. O gesto só vira
  // deslize quando anda mais de lado que pra baixo: rolar a lista continua livre.
  // O card anda direto pelo DOM: estado a cada pixel re-renderizava o card
  // inteiro no meio do gesto e travava no celular. Estado só muda com a direção.
  const swipeable = pending && !selectionMode;
  const drag = useRef<{ x: number; y: number; horizontal: boolean | null; dx: number } | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const [dir, setDir] = useState<-1 | 0 | 1>(0);

  const moveCard = (dx: number, animate: boolean) => {
    const el = cardRef.current;
    if (!el) return;
    el.style.transition = animate ? "transform 200ms var(--ease-out-soft)" : "";
    el.style.transform = dx ? `translateX(${dx}px)` : "";
    if (labelRef.current) labelRef.current.style.opacity = Math.abs(dx) < 40 ? "0.5" : "1";
  };

  const onTouchStart = (e: TouchEvent) => {
    ignoreNextClick.current = false;
    if (canSelect) longPress.onTouchStart();
    if (!swipeable) return;
    drag.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, horizontal: null, dx: 0 };
  };
  const onTouchMove = (e: TouchEvent) => {
    longPress.onTouchMove();
    const d = drag.current;
    if (!d) return;
    const mx = e.touches[0].clientX - d.x;
    const my = e.touches[0].clientY - d.y;
    if (d.horizontal === null && (Math.abs(mx) > 8 || Math.abs(my) > 8)) d.horizontal = Math.abs(mx) > Math.abs(my);
    if (!d.horizontal) return;
    d.dx = mx;
    moveCard(mx, false);
    setDir(mx > 0 ? 1 : mx < 0 ? -1 : 0);
  };
  const onTouchEnd = () => {
    longPress.onTouchEnd();
    const d = drag.current;
    drag.current = null;
    if (!d?.horizontal) return;
    ignoreNextClick.current = true;
    if (d.dx > SWIPE_TRIGGER) {
      tapHaptic();
      onPlanilhar();
    } else if (d.dx < -SWIPE_TRIGGER) {
      tapHaptic();
      onDismiss();
    }
    moveCard(0, true);
    setDir(0);
  };

  return (
    <>
      {/* content-visibility: card fora da tela não é pintado (lista de até 200). */}
      <div className="relative overflow-hidden rounded-2xl animate-rise stagger [contain-intrinsic-size:auto_220px] [content-visibility:auto]" style={stagger(index)}>
        {/* O que o gesto vai fazer aparece por trás do card. */}
        {dir !== 0 && (
          <div
            aria-hidden="true"
            className={cn(
              "absolute inset-0 flex items-center px-8 text-white",
              dir > 0 ? "justify-start bg-success-solid" : "justify-end bg-danger-solid",
            )}
          >
            <span ref={labelRef} className="flex flex-col items-center gap-1 text-[15px] font-semibold opacity-50 transition-opacity">
              {dir > 0 ? <Check size={26} /> : <X size={26} />}
              {dir > 0 ? "Apostei" : "Caiu"}
            </span>
          </div>
        )}
        <div
          ref={cardRef}
          className={cn(
            "relative rounded-2xl border border-transparent bg-card",
            checked && "border-accent/70 bg-accent/[0.07]",
            selectionMode && "press-sm cursor-pointer select-none",
            // Gesto de lado é nosso; de cima pra baixo continua do navegador.
            swipeable && "touch-pan-y",
          )}
          onClickCapture={(event) => {
            if (ignoreNextClick.current) {
              ignoreNextClick.current = false;
              event.stopPropagation();
              event.preventDefault();
              return;
            }
            // No modo de seleção o card inteiro é o alvo: os botões dele não
            // disparam, o toque só marca/desmarca.
            if (selectionMode) {
              event.stopPropagation();
              event.preventDefault();
              onToggle();
            }
          }}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          onTouchCancel={onTouchEnd}
        >
          <TipCard
            tip={tip}
            now={now}
            onMore={() => setSheet("menu")}
            onUndismiss={onUndismiss}
            onOpenBet={onOpenBet}
            selecting={selectionMode}
            leading={selectionMode && <CheckBox checked={checked} />}
          />
        </div>
      </div>

      {/* Fora do invólucro de propósito: evento de dentro de um portal sobe
          pela árvore do React, e um toque longo num campo do sheet entraria no
          modo de seleção (que depois engoliria os cliques). */}
      {opened.current.has("menu") && (
      <TipActionsSheet
        tip={tip}
        open={sheet === "menu"}
        onOpenChange={(o) => !o && setSheet(null)}
        onApostei={() => {
          setSheet(null);
          onPlanilhar();
        }}
        onCaiu={() => {
          setSheet(null);
          onDismiss();
        }}
        onOddMudou={
          canCalc
            ? () => setSheet("calc")
            : pending && tip.calcLink
              ? () => {
                  setSheet(null);
                  window.open(tip.calcLink!, "_blank", "noopener,noreferrer");
                }
              : undefined
        }
        onDetalhes={() => setSheet("message")}
      />
      )}
      {opened.current.has("message") && (
        <TipMessageSheet
          tip={tip}
          fair={fair}
          open={sheet === "message"}
          onOpenChange={(o) => !o && setSheet(null)}
          onOpenCalc={canCalc ? () => setSheet("calc") : undefined}
        />
      )}
      {/* Monta só aberto: o campo de odd nasce da tip a cada abertura. */}
      {canCalc && sheet === "calc" && (
        <TipOddCalcSheet
          tip={tip}
          fair={fair!}
          open
          onOpenChange={(o) => !o && setSheet(null)}
          onApostei={(initial) => {
            setSheet(null);
            onPlanilhar(initial);
          }}
          onDismiss={() => {
            setSheet(null);
            onDismiss();
          }}
        />
      )}
    </>
  );
}
