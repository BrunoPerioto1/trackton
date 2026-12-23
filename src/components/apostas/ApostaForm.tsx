import { useEffect, useState } from "react";
import { Check, CircleNotch } from "@phosphor-icons/react";
import { DeskModalBody, DeskModalFooter } from "@/components/desktop/modal";
import { DK_PRIMARY, DK_SECONDARY } from "@/components/desktop/styles";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { type BetItem } from "@/api/routes/get-bets";
import { useApostaForm } from "@/hooks/apostas/use-aposta-form";
import { useSports, findSport } from "@/hooks/queries/use-sports";
import { useBetSlipScan, pickImages } from "@/hooks/apostas/use-bet-slip-scan";
import { BetSlipUpload } from "./BetSlipUpload";
import { OddBoostHint } from "./OddBoostHint";
import { MatchedTipsCard } from "./MatchedTipsCard";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/lib/format";
import type { AiFieldMark } from "@/hooks/apostas/use-aposta-form";

const CONTROL = "h-10 min-h-10 w-full rounded-lg border border-line bg-background px-3 text-[13px] text-foreground outline-none placeholder:text-ink3 focus:border-accent sm:min-h-10 sm:text-[13px]";
const ring = (mark?: AiFieldMark) => (mark?.check ? "border-warning focus:border-warning" : "");

/** Rótulo em cima, com a procedência da leitura à direita. Some ao digitar por cima. */
function Field({ label, htmlFor, mark, className, children }: { label: string; htmlFor: string; mark?: AiFieldMark; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-2 text-[12px]">
        <label htmlFor={htmlFor} className="text-ink2">{label}</label>
        {mark?.filled && (
          <span className={cn("text-[11px] font-medium", mark.check ? "text-warning" : "text-accent-text")}>
            {mark.check ? "confira" : "lido do print"}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

interface ApostaFormProps {
  onApostaAdded: (aposta: BetItem) => void;
  initialData?: BetItem;
  isEditing?: boolean;
  /** Prints colados na lista de Apostas: já entram lendo, sem passar pelo vazio. */
  pendingImage?: File | File[] | null;
  onPendingImageConsumed?: () => void;
  onCancel: () => void;
}

export function ApostaForm({
  onApostaAdded,
  initialData,
  isEditing = false,
  pendingImage,
  onPendingImageConsumed,
  onCancel,
}: ApostaFormProps) {
  const scan = useBetSlipScan();

  // Lote: enquanto sobrar bilhete na fila, salvar não fecha o modal — limpa o
  // formulário e já começa a ler o próximo.
  function handleSaved(aposta: BetItem) {
    if (scan.remaining === 0) {
      onApostaAdded(aposta);
      return;
    }
    resetForm();
    // Só a legenda digitada segue pro próximo: a casa do bilhete anterior não
    // vale pro seguinte, e sem hint a IA lê a logo do próprio print.
    void scan.next(caption.trim() || undefined).then((p) => p && applyAiFields(p));
  }

  const {
    formData,
    setField,
    houses,
    submitting,
    potentialReturn,
    handleSubmit,
    aiMarks,
    originalOdd,
    tipId,
    setTipId,
    applyAiFields,
    resetForm,
  } = useApostaForm({ onApostaAdded: handleSaved, initialData, isEditing });
  const sports = useSports();
  const sportValue = findSport(sports, formData.sport)?.name ?? formData.sport;
  // Legenda da casa, como no Telegram: digitar "kto" antes de colar o print
  // evita que a IA tenha que adivinhar a casa pela logo.
  const [caption, setCaption] = useState("");
  const houseName = houses.find((h) => h.id === formData.houseId)?.name;
  // A legenda digitada vence o select: é o gesto mais recente do usuário.
  const hint = caption.trim() || houseName;

  const read = async (files: File | Blob | File[]) => {
    const parsed = await scan.scan(files, hint);
    if (parsed) applyAiFields(parsed);
  };

  /** Mais uma imagem do MESMO bilhete: relê tudo junto e reescreve os campos. */
  const addPart = async (file: File) => {
    const parsed = await scan.addPart(file, hint);
    if (parsed) applyAiFields(parsed);
  };

  // Print colado na tela de Apostas antes do modal existir: o arquivo viaja
  // como prop e a leitura começa assim que o form monta.
  useEffect(() => {
    if (!pendingImage || (Array.isArray(pendingImage) && !pendingImage.length)) return;
    void read(pendingImage);
    onPendingImageConsumed?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingImage]);

  // Ctrl+V funciona a qualquer momento com o modal aberto, sem precisar focar
  // a faixa de upload.
  useEffect(() => {
    if (isEditing) return;
    const onPaste = (e: ClipboardEvent) => {
      const files = pickImages(e.clipboardData);
      if (!files.length) return;
      e.preventDefault();
      void read(files);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditing, hint]);

  // Campo em falta é avisado pelo toast do hook: sem o balão nativo (noValidate).
  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-col">
      <DeskModalBody>
        {/* Edição de aposta já registrada não lê print: só o cadastro novo. */}
        {!isEditing && (
          <BetSlipUpload
            status={scan.status}
            preview={scan.preview}
            error={scan.error}
            houseName={houseName}
            caption={caption}
            onCaptionChange={setCaption}
            onFiles={(files) => void read(files)}
            onAddPart={(file) => void addPart(file)}
            missing={scan.result?.missing}
            oddFromSelections={scan.result?.oddFromSelections}
            batch={{ index: scan.index, total: scan.total }}
            onRetry={() => void scan.retry(hint).then((p) => p && applyAiFields(p))}
            onReset={() => {
              scan.reset();
              resetForm();
              setCaption("");
            }}
          />
        )}

        <div className="grid grid-cols-2 gap-x-3 gap-y-3.5">
          <Field label="Evento" htmlFor="evento" mark={aiMarks.game} className="col-span-2">
            <input id="evento" placeholder="Ex.: Palmeiras x Flamengo" className={cn(CONTROL, ring(aiMarks.game))} value={formData.game} onChange={(e) => setField("game", e.target.value)} />
          </Field>

          <Field label="Mercado" htmlFor="mercado" mark={aiMarks.market} className="col-span-2">
            <input id="mercado" placeholder="Ex.: Mais de 2.5 gols" className={cn(CONTROL, ring(aiMarks.market))} value={formData.market} onChange={(e) => setField("market", e.target.value)} />
          </Field>

          <Field label="Casa" htmlFor="casa" mark={aiMarks.houseId}>
            <Select value={formData.houseId?.toString() ?? ""} onValueChange={(value) => setField("houseId", Number(value))}>
              <SelectTrigger id="casa" className={cn(CONTROL, ring(aiMarks.houseId))}><SelectValue placeholder="Escolha" /></SelectTrigger>
              <SelectContent>
                {houses.map((h) => (
                  <SelectItem key={h.id} value={h.id.toString()}>{h.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label="Esporte" htmlFor="esporte" mark={aiMarks.sport}>
            <Select value={sportValue} onValueChange={(value) => setField("sport", value)}>
              <SelectTrigger id="esporte" className={cn(CONTROL, ring(aiMarks.sport))}><SelectValue placeholder="Escolha" /></SelectTrigger>
              <SelectContent>
                {/* Texto fora da lista (aposta antiga) continua aparecendo pra não sumir na edição. */}
                {sportValue && !findSport(sports, sportValue) && <SelectItem value={sportValue}>{sportValue}</SelectItem>}
                {sports.map((s) => (
                  <SelectItem key={s.id} value={s.name}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label="Odd" htmlFor="odd" mark={aiMarks.odd}>
            <div className="relative">
              <input id="odd" type="number" step="0.01" placeholder="0,00" className={cn(CONTROL, "tabular-nums", ring(aiMarks.odd), originalOdd !== null && "pr-24")} value={formData.odd} onChange={(e) => setField("odd", e.target.value)} />
              <OddBoostHint originalOdd={originalOdd} />
            </div>
          </Field>

          <Field label="Valor" htmlFor="stake" mark={aiMarks.stake}>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[13px] text-ink3">R$</span>
              <input id="stake" type="number" step="0.01" placeholder="0,00" className={cn(CONTROL, "pl-9 tabular-nums", ring(aiMarks.stake))} value={formData.stake} onChange={(e) => setField("stake", e.target.value)} />
            </div>
          </Field>

          {isEditing && (
            <Field label="Data e hora" htmlFor="bet-time" className="col-span-2">
              <input id="bet-time" type="datetime-local" className={CONTROL} value={formData.betTime} onChange={(e) => setField("betTime", e.target.value)} />
            </Field>
          )}
        </div>

        {scan.result && (
          <MatchedTipsCard tips={scan.result.matchedTips} selected={tipId} onSelect={setTipId} />
        )}

        {potentialReturn && (
          <div className="flex items-center justify-between gap-3 rounded-lg bg-success/10 px-3.5 py-3 tabular-nums">
            <span className="text-[12px] text-ink2">Se ganhar, volta {formatMoney(potentialReturn.total)}</span>
            <strong className="text-[14px] font-semibold text-success">{formatMoney(potentialReturn.profit, { signed: true })}</strong>
          </div>
        )}
      </DeskModalBody>

      <DeskModalFooter>
        <button type="button" onClick={onCancel} disabled={submitting} className={DK_SECONDARY}>
          Cancelar
        </button>
        <button type="submit" disabled={submitting} className={DK_PRIMARY}>
          {submitting ? <CircleNotch size={14} className="animate-spin" /> : <Check size={14} weight="bold" />}
          {submitting
            ? "Salvando…"
            : isEditing
              ? "Salvar"
              : scan.remaining > 0
                ? `Registrar e ler o próximo (${scan.remaining})`
                : tipId
                  ? "Registrar e vincular"
                  : "Registrar aposta"}
        </button>
      </DeskModalFooter>
    </form>
  );
}
