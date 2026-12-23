import { useRef, useState, type TouchEvent } from "react";
import { Calculator, Check, Info, X } from "@phosphor-icons/react";
import { BottomSheet } from "@/components/apostas/BottomSheet";
import { CheckBox } from "@/components/ui/sheet-parts";
import { SwipeBackdrop } from "@/components/ui/swipe-backdrop";
import { cn } from "@/lib/utils";
import { stagger } from "@/lib/motion";
import { tapHaptic } from "@/lib/haptics";
import { formatMoney, formatOdd, houseDisplayName } from "@/lib/format";
import { pendingAccounts } from "@/lib/tip-accounts";
import { parseFairOdd } from "@/lib/odd-calc";
import { useLongPress } from "@/hooks/apostas/use-long-press";
import { useSwipeActions } from "@/hooks/use-swipe-actions";
import type { TipItem } from "@/api/routes/get-tips";
import { TipCard } from "./TipCard";
import { TipMessageSheet } from "./TipMessageSheet";
import { TipOddCalcSheet } from "./TipOddCalcSheet";

/** Valores que o "Odd mudou?" leva pro planilhar (stake e odd de agora). */
export type TipPlanilharInitial = { stake: number | null; odd: number };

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
  const partial = pendingAccounts(tip).length > 0;
  const rows = [
    { icon: Check, title: partial ? "Apostei nas que faltam" : "Apostei", hint: "Abre a confirmação de valor, odd e casa", tone: "text-success", onClick: onApostei },
    partial
      ? { icon: X, title: "Não peguei nas que faltam", hint: "A aposta fica só com as contas já planilhadas", tone: "text-danger", onClick: onCaiu }
      : { icon: X, title: "Caiu", hint: "Tira a tip da lista", tone: "text-danger", onClick: onCaiu },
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
  onUnplan,
  onPlanAccount,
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
  onUnplan: () => void;
  onPlanAccount: (accountId: number) => void;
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

  // Deslizar só na fila pendente e fora do modo de seleção.
  const swipeable = pending && !selectionMode;
  const cardRef = useRef<HTMLDivElement>(null);
  const swipe = useSwipeActions({ cardRef, enabled: swipeable, onRight: () => onPlanilhar(), onLeft: onDismiss });

  const onTouchStart = (e: TouchEvent) => {
    ignoreNextClick.current = false;
    if (canSelect) longPress.onTouchStart();
    swipe.onTouchStart(e);
  };
  const onTouchMove = (e: TouchEvent) => {
    longPress.onTouchMove();
    swipe.onTouchMove(e);
  };
  const onTouchEnd = () => {
    longPress.onTouchEnd();
    if (swipe.onTouchEnd()) ignoreNextClick.current = true;
  };
  const onTouchCancel = () => {
    longPress.onTouchCancel();
    swipe.onTouchCancel();
  };

  return (
    <>
      {/* content-visibility: card fora da tela não é pintado (lista de até 200). */}
      <div className="relative overflow-hidden rounded-2xl animate-rise stagger [contain-intrinsic-size:auto_220px] [content-visibility:auto]" style={stagger(index)}>
        <SwipeBackdrop dir={swipe.dir} labelRef={swipe.labelRef} right="Apostei" left={pendingAccounts(tip).length ? "Não peguei" : "Caiu"} />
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
          onTouchCancel={onTouchCancel}
        >
          <TipCard
            tip={tip}
            now={now}
            onMore={() => setSheet("menu")}
            onUndismiss={onUndismiss}
            onOpenBet={onOpenBet}
            onUnplan={onUnplan}
            onPlanAccount={onPlanAccount}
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
