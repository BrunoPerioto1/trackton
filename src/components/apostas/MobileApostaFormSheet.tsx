import { useEffect, useState } from "react";
import { SheetSelectField } from "./SheetSelectField";
import { CasaSheet } from "./CasaSheet";
import { SportSheet } from "./SportSheet";
import { SportIcon } from "./SportIcon";
import { useSports, findSport } from "@/hooks/queries/use-sports";
import { DataHoraSheet, formatDataHora } from "./DataHoraSheet";
import { Input } from "@/components/ui/input";
import { FormSheet } from "@/components/ui/form-sheet";
import { formatDate, formatMoney, formatTime, houseDisplayName } from "@/lib/format";
import { CalendarBlank } from "@phosphor-icons/react";
import { HouseAvatar } from "@/components/ui/house-avatar";
import { cn } from "@/lib/utils";
import { useApostaForm } from "@/hooks/apostas/use-aposta-form";
import { type BetItem } from "@/api/routes/get-bets";
import { useBetSlipScan } from "@/hooks/apostas/use-bet-slip-scan";
import { BetSlipUpload } from "./BetSlipUpload";
import { AiFieldLabel } from "./AiFieldLabel";
import { aiFieldRing } from "@/lib/ai-field";
import { OddBoostHint } from "./OddBoostHint";
import { MatchedTipsCard } from "./MatchedTipsCard";

// Mesmo rótulo do FormField (AiFieldLabel acrescenta o selo de "lido pela IA").
const fieldLabel = "text-[13px] font-medium uppercase tracking-[0.08em] text-zinc-500";
// Campos do celular: caixa cheia, alta, sem contorno até receber o foco.
const fieldBox = "h-14 rounded-2xl border-transparent bg-foreground/[0.05] px-5 text-[17px]";
const selectBox = "min-h-14 rounded-2xl border-transparent bg-foreground/[0.05] px-4 text-[17px]";

interface MobileApostaFormSheetProps {
  open: boolean;
  onClose: () => void;
  onApostaAdded: (aposta: BetItem) => void;
  initialData?: BetItem;
  isEditing?: boolean;
  /** Prints colados na lista de Apostas: já entram lendo, sem passar pelo vazio. */
  pendingImage?: File | File[] | null;
  onPendingImageConsumed?: () => void;
}

export function MobileApostaFormSheet({ open, onClose, onApostaAdded, initialData, isEditing = false, pendingImage, onPendingImageConsumed }: MobileApostaFormSheetProps) {
  const [casaOpen, setCasaOpen] = useState(false);
  const [sportOpen, setSportOpen] = useState(false);
  const sports = useSports();
  const [dataHoraOpen, setDataHoraOpen] = useState(false);
  const scan = useBetSlipScan();

  // Lote: com bilhete sobrando na fila, salvar não fecha a sheet — limpa os
  // campos e já começa a ler o próximo print.
  function handleSaved(aposta: BetItem) {
    if (scan.remaining === 0) {
      onApostaAdded(aposta);
      onClose();
      return;
    }
    resetForm();
    // Só a legenda digitada segue pro próximo: a casa do bilhete anterior não
    // vale pro seguinte, e sem hint a IA lê a logo do próprio print.
    void scan.next(caption.trim() || undefined).then((p) => p && applyAiFields(p));
  }

  const { formData, setFormData, setField, houses, submitting, potentialReturn, handleSubmit, aiMarks, originalOdd, tipId, setTipId, applyAiFields, resetForm } = useApostaForm({
    onApostaAdded: handleSaved,
    initialData,
    isEditing,
  });
  // Legenda da casa, como no Telegram: digitar "kto" antes de escolher a
  // imagem evita que a IA tenha que adivinhar a casa pela logo.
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

  useEffect(() => {
    if (!pendingImage || (Array.isArray(pendingImage) && !pendingImage.length)) return;
    void read(pendingImage);
    onPendingImageConsumed?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingImage]);

  return (
    <FormSheet
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      title={isEditing ? "Editar aposta" : "Nova aposta"}
      formId="mobile-aposta-form"
      submitting={submitting}
      submitLabel={
        isEditing
          ? "Salvar alterações"
          : scan.remaining > 0
            ? `Registrar e ler o próximo (${scan.remaining})`
            : tipId
              ? "Registrar e vincular"
              : "Registrar aposta"
      }
    >
      <form id="mobile-aposta-form" onSubmit={handleSubmit} className="flex flex-col gap-5 pb-2">
        {/* Edição de aposta já registrada não lê print — só o cadastro novo. */}
        {!isEditing && (
          <BetSlipUpload
            variant="mobile"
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

        {!isEditing && (
          <div className="flex items-center gap-3 text-sm text-zinc-500" aria-hidden="true">
            <span className="h-px flex-1 bg-foreground/10" />
            ou preencha à mão
            <span className="h-px flex-1 bg-foreground/10" />
          </div>
        )}

        {/* Na ordem do bilhete: jogo, mercado, odd e stake, casa e esporte. */}
        <div className="space-y-2">
          <AiFieldLabel htmlFor="bet-game" mark={aiMarks.game} className={fieldLabel}>{isEditing ? "Evento" : "Jogo"}</AiFieldLabel>
          <Input
            placeholder="Ex: Palmeiras x Flamengo"
            id="bet-game"
            className={cn(fieldBox, aiFieldRing(aiMarks.game))}
            value={formData.game}
            onChange={(e) => setField("game", e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <AiFieldLabel htmlFor="bet-market" mark={aiMarks.market} className={fieldLabel}>Mercado</AiFieldLabel>
          {/* Quebra em várias linhas em vez de cortar o mercado longo. */}
          <textarea
            placeholder="Ex: Mais de 2,5 gols"
            id="bet-market"
            rows={1}
            className={cn(fieldBox, "block h-auto min-h-14 w-full resize-none overflow-hidden border py-4 leading-snug text-foreground outline-none placeholder:text-muted-foreground [field-sizing:content] focus:border-accent", aiFieldRing(aiMarks.market))}
            value={formData.market}
            onChange={(e) => setField("market", e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <AiFieldLabel htmlFor="bet-odd" mark={aiMarks.odd} className={fieldLabel}>Odd</AiFieldLabel>
            {/* type="text", não "number": com locale pt-BR o input numérico
                trata a vírgula como caractere inválido e zera o valor sem
                avisar — justamente o separador que o placeholder pede. */}
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-zinc-500">@</span>
              <Input
                type="text"
                inputMode="decimal"
                placeholder="1,92"
                id="bet-odd"
                className={cn(fieldBox, "pl-10", aiFieldRing(aiMarks.odd), originalOdd !== null && "pr-24")}
                value={formData.odd}
                onChange={(e) => setField("odd", e.target.value)}
              />
              <OddBoostHint originalOdd={originalOdd} />
            </div>
          </div>
          <div className="space-y-2">
            <AiFieldLabel htmlFor="bet-stake" mark={aiMarks.stake} className={fieldLabel}>Stake</AiFieldLabel>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-zinc-500">R$</span>
              <Input
                type="text"
                inputMode="decimal"
                placeholder="100,00"
                id="bet-stake"
                className={cn(fieldBox, "pl-12", aiFieldRing(aiMarks.stake))}
                value={formData.stake}
                onChange={(e) => setField("stake", e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <AiFieldLabel mark={aiMarks.houseId} className={fieldLabel}>Casa</AiFieldLabel>
            <SheetSelectField
              summary={houseName ? houseDisplayName(houseName) : ""}
              placeholder="Escolher"
              onOpen={() => setCasaOpen(true)}
              leading={houseName && <HouseAvatar name={houseName} size="sm" className="h-7 w-7" />}
              className={selectBox}
            />
          </div>
          <div className="space-y-2">
            <AiFieldLabel mark={aiMarks.sport} className={fieldLabel}>Esporte</AiFieldLabel>
            <SheetSelectField
              summary={findSport(sports, formData.sport)?.name ?? formData.sport}
              placeholder="Escolher"
              onOpen={() => setSportOpen(true)}
              leading={formData.sport && <SportIcon name={findSport(sports, formData.sport)?.name} className="shrink-0 text-zinc-400" />}
              className={cn(selectBox, aiFieldRing(aiMarks.sport))}
            />
          </div>
        </div>

        {isEditing && (
          <div className="space-y-2">
            <span className={fieldLabel}>Horário do jogo</span>
            <SheetSelectField
              summary={formatDataHora(formData.betTime)}
              onOpen={() => setDataHoraOpen(true)}
              leading={<CalendarBlank size={20} className="shrink-0 text-zinc-400" />}
              className={selectBox}
            />
            {initialData?.eventStartAt && (
              <p className="pt-1 text-sm text-zinc-500">
                Planilhada em {formatDate(initialData.betTime)} às {formatTime(initialData.betTime)}
              </p>
            )}
          </div>
        )}

        {scan.result && (
          <MatchedTipsCard tips={scan.result.matchedTips} selected={tipId} onSelect={setTipId} />
        )}

        {potentialReturn && (
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-foreground/[0.045] px-5 py-4">
            <span className="text-[15px] text-zinc-400">{isEditing ? "Se ganhar" : "Retorno se ganhar"}</span>
            <span className="flex items-baseline gap-2.5 tabular-nums">
              <span className="text-lg font-semibold">{formatMoney(potentialReturn.total)}</span>
              <span className="text-[15px] font-medium text-success">{formatMoney(potentialReturn.profit, { signed: true })}</span>
            </span>
          </div>
        )}
      </form>

      <DataHoraSheet
        open={dataHoraOpen}
        onOpenChange={setDataHoraOpen}
        value={formData.betTime}
        onApply={(betTime) => setFormData({ ...formData, betTime })}
      />

      <SportSheet
        multiple={false}
        open={sportOpen}
        onOpenChange={setSportOpen}
        sports={sports}
        selected={[findSport(sports, formData.sport)?.id ?? 0]}
        onChange={(ids) => setField("sport", sports.find((s) => s.id === ids[0])?.name ?? formData.sport)}
      />

      <CasaSheet
        multiple={false}
        open={casaOpen}
        onOpenChange={setCasaOpen}
        houses={houses}
        houseIds={formData.houseId ? [formData.houseId] : []}
        onChange={(ids) => setFormData({ ...formData, houseId: ids[0] })}
      />
    </FormSheet>
  );
}
