import { useEffect, useRef, useState } from "react";
import {
  ArrowCounterClockwise,
  ArrowsClockwise,
  Camera,
  CheckCircle,
  Circle,
  CircleNotch,
  Image as ImageIcon,
  MagnifyingGlassPlus,
  Plus,
  Sparkle,
  Trash,
} from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { pickImages, type ScanPreview, type ScanStatus } from "@/hooks/apostas/use-bet-slip-scan";
import { usePlan } from "@/hooks/queries/use-plan";
import { DK_SECONDARY } from "@/components/desktop/styles";

interface BetSlipUploadProps {
  status: ScanStatus;
  preview: ScanPreview | null;
  error: string | null;
  houseName?: string;
  /** Legenda da casa, como no Telegram. Texto livre — o backend resolve. */
  caption: string;
  onCaptionChange: (value: string) => void;
  /** Cada arquivo é um bilhete: mais de um entra como lote. */
  onFiles: (files: File[]) => void;
  /** Mais uma imagem DO MESMO bilhete (print grande, dividido). */
  onAddPart: (file: File) => void;
  /** Campos que a IA não leu — a tela diz quais em vez de deixar adivinhar. */
  missing?: string[];
  /** Odd deduzida das seleções porque o bilhete não mostrava a total. */
  oddFromSelections?: boolean;
  /** Posição no lote: "bilhete 2 de 5". Só aparece com mais de um. */
  batch?: { index: number; total: number };
  onRetry: () => void;
  /** Limpa print E campos. "Trocar" e "Remover" passam por aqui. */
  onReset: () => void;
  /** Mobile troca a faixa por dois botões: Galeria e Câmera. */
  variant?: "band" | "mobile";
}

const kb = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

const chip =
  "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] transition-colors";

// A API não informa progresso: as etapas andam pelo relógio (como o Multi Step
// Loader do Aceternity) e a última espera a resposta, sem voltar pro começo.
const READING_STEPS = ["Preparando a imagem", "Lendo o bilhete", "Identificando evento e mercado", "Conferindo odd e valor"];
const STEP_MS = [700, 2000, 2200];

/**
 * Leituras por IA do dia no Grátis (print e áudio, site e bot somados). No
 * Pro não aparece. Acabou a cota: o registro digitado continua liberado.
 */
function AiQuotaLine({ used, limit }: { used: number; limit: number }) {
  if (used >= limit)
    return (
      <p className="text-[11px] leading-snug text-warning">
        Você usou as {limit} leituras por IA de hoje. Registre digitando abaixo ou{" "}
        <Link to="/plano" className="underline underline-offset-2">assine o Pro</Link> pra ler sem limite.
      </p>
    );
  return (
    <p className="text-[11px] text-zinc-500">
      {used} de {limit} leituras por IA hoje ·{" "}
      <Link to="/plano" className="underline underline-offset-2 hover:text-foreground">Pro lê sem limite</Link>
    </p>
  );
}

/** Monta a cada leitura (o corpo troca de ramo), então sempre começa do passo 1. */
function ReadingSteps() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (step >= READING_STEPS.length - 1) return;
    const id = setTimeout(() => setStep((s) => s + 1), STEP_MS[step]);
    return () => clearTimeout(id);
  }, [step]);

  return (
    <ol className="space-y-1" aria-label="Lendo bilhete">
      {READING_STEPS.map((text, i) => (
        <li
          key={text}
          className={cn(
            "flex items-center gap-1.5 text-[11px] transition-colors duration-300",
            i < step ? "text-zinc-500" : i === step ? "font-medium text-accent-text" : "text-zinc-600",
          )}
        >
          {i < step ? (
            <CheckCircle weight="fill" className="h-3 w-3 text-success animate-in zoom-in-50 duration-200" />
          ) : i === step ? (
            <CircleNotch className="h-3 w-3 animate-spin" />
          ) : (
            <Circle className="h-3 w-3" />
          )}
          {i === step ? `${text}…` : text}
        </li>
      ))}
    </ol>
  );
}

export function BetSlipUpload({
  status,
  preview,
  error,
  houseName,
  caption,
  onCaptionChange,
  onFiles,
  onAddPart,
  missing = [],
  oddFromSelections = false,
  batch,
  onRetry,
  onReset,
  variant = "band",
}: BetSlipUploadProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const partInput = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [zoom, setZoom] = useState(false);
  const { plan } = usePlan();
  const quota = plan?.aiDaily ?? null;
  const quotaLine = quota && <AiQuotaLine used={quota.used} limit={quota.limit} />;
  // dragenter/dragleave disparam para cada filho; o contador evita a borda
  // piscando enquanto o cursor atravessa o conteúdo da área.
  const dragDepth = useRef(0);

  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setZoom(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoom]);

  const take = (files: File[]) => {
    if (files.length) onFiles(files);
  };

  // Trocar de bilhete é começar do zero: zera os campos antes de abrir o
  // seletor, senão o evento/odd do print anterior fica parado na tela até a
  // nova leitura terminar (ou para sempre, se ela falhar).
  const replace = () => {
    onReset();
    fileInput.current?.click();
  };

  const dropZone = {
    onDragEnter: (e: React.DragEvent) => {
      e.preventDefault();
      dragDepth.current++;
      setDragging(true);
    },
    onDragOver: (e: React.DragEvent) => e.preventDefault(),
    onDragLeave: (e: React.DragEvent) => {
      e.preventDefault();
      if (--dragDepth.current <= 0) {
        dragDepth.current = 0;
        setDragging(false);
      }
    },
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      dragDepth.current = 0;
      setDragging(false);
      take(pickImages(e.dataTransfer));
    },
  };

  const inputs = (
    <>
      {/* multiple: escolher 5 prints registra 5 apostas, uma de cada vez. */}
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          take(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />
      <input
        ref={cameraInput}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          take(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />
      {/* Separado do de cima de propósito: aqui a imagem entra no bilhete
          atual em vez de virar uma aposta nova. */}
      <input
        ref={partInput}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onAddPart(file);
          e.target.value = "";
        }}
      />
    </>
  );

  const thumb = preview && (
    <button
      type="button"
      onClick={() => setZoom(true)}
      className="h-[58px] w-[58px] flex-none overflow-hidden rounded-lg border border-foreground/10 transition-colors hover:border-foreground/25"
      aria-label="Ampliar print"
    >
      <img src={preview.url} alt="Print do bilhete" className="h-full w-full object-cover" />
    </button>
  );

  const fileLine = (
    <p className="truncate text-[11px] text-zinc-500">
      {[
        batch && batch.total > 1 ? `bilhete ${batch.index} de ${batch.total}` : null,
        houseName,
        preview?.name,
        preview && preview.parts > 1 ? `${preview.parts} partes` : null,
        preview ? kb(preview.size) : null,
      ]
        .filter(Boolean)
        .join(" · ")}
    </p>
  );

  const addPartButton = (
    <button
      type="button"
      onClick={() => partInput.current?.click()}
      className={cn(chip, "text-zinc-400 hover:bg-foreground/5 hover:text-foreground")}
      title="O bilhete não coube num print só: manda o resto que a IA lê tudo como uma aposta"
    >
      <Plus className="h-3 w-3" />
      Adicionar parte
    </button>
  );

  // O que a IA não leu vira texto na tela. Antes o campo só ficava vazio e o
  // usuário não sabia se a leitura falhou ou se o bilhete não tinha aquilo.
  const notes = (
    <>
      {missing.length > 0 && (
        <p className="text-[11px] leading-snug text-warning">
          Não identifiquei: {missing.join(", ")} — preencha na mão
          {preview && preview.parts < 4 ? " ou mande a parte que faltou" : ""}.
        </p>
      )}
      {oddFromSelections && (
        <p className="text-[11px] leading-snug text-warning">
          O bilhete não mostra a odd total: calculei pelas seleções. Confira.
        </p>
      )}
    </>
  );

  const body = () => {
    if (status === "reading")
      return (
        <div className="flex items-start gap-3">
          {thumb}
          <div className="min-w-0 flex-1 space-y-1.5">
            <ReadingSteps />
            {fileLine}
          </div>
        </div>
      );

    if (status === "error")
      return (
        <div className="flex items-start gap-3">
          {thumb}
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-xs font-medium text-warning">
              {error ?? "Não consegui ler esse print"}
            </p>
            <p className="text-[11px] leading-snug text-zinc-500">
              Tente um print da aposta confirmada, com evento, odd e valor visíveis — ou
              registre manualmente abaixo.
            </p>
            <div className="flex flex-wrap items-center gap-1 pt-0.5">
              <button
                type="button"
                onClick={onRetry}
                className={cn(chip, "text-accent-text hover:bg-accent/15")}
              >
                <ArrowCounterClockwise className="h-3 w-3" />
                Tentar de novo
              </button>
              {addPartButton}
              <button
                type="button"
                onClick={replace}
                className={cn(chip, "text-zinc-400 hover:bg-foreground/5 hover:text-foreground")}
              >
                <ArrowsClockwise className="h-3 w-3" />
                Escolher outra
              </button>
            </div>
          </div>
        </div>
      );

    if (status === "done" && variant === "band")
      return (
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            {thumb}
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold">Print lido</p>
              <p className="text-[12px] text-ink2">Confira antes de registrar</p>
            </div>
            <button type="button" onClick={replace} className={DK_SECONDARY}>Trocar</button>
          </div>
          {fileLine}
          {notes}
          <div className="flex flex-wrap items-center gap-1">
            {addPartButton}
            <button type="button" onClick={onReset} className={cn(chip, "text-danger hover:bg-danger/10")}>
              <Trash className="h-3 w-3" />
              Remover
            </button>
          </div>
        </div>
      );

    if (status === "done")
      return (
        <div className="flex items-start gap-3">
          {thumb}
          <div className="min-w-0 flex-1 space-y-1">
            <span className={cn(chip, "bg-success/15 font-medium text-success")}>
              <Sparkle className="h-3 w-3" />
              Lido pela IA
            </span>
            {fileLine}
            {notes}
            <div className="flex flex-wrap items-center gap-1 pt-0.5">
              {addPartButton}
              <button
                type="button"
                onClick={() => setZoom(true)}
                className={cn(chip, "text-zinc-400 hover:bg-foreground/5 hover:text-foreground")}
              >
                <MagnifyingGlassPlus className="h-3 w-3" />
                Ampliar
              </button>
              <button
                type="button"
                onClick={replace}
                className={cn(chip, "text-zinc-400 hover:bg-foreground/5 hover:text-foreground")}
              >
                <ArrowsClockwise className="h-3 w-3" />
                Trocar
              </button>
              <button
                type="button"
                onClick={onReset}
                className={cn(chip, "text-danger hover:bg-danger/10")}
              >
                <Trash className="h-3 w-3" />
                Remover
              </button>
            </div>
          </div>
        </div>
      );

    // vazio. Celular: ler o print é o caminho principal, com Galeria em
    // destaque. A casa sai daqui: a IA já lê a casa pela logo.
    if (variant === "mobile")
      return (
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <Sparkle size={26} className="mt-0.5 shrink-0 text-accent-text" />
            <div className="min-w-0">
              <p className="text-lg font-semibold leading-tight">Mande o print do bilhete</p>
              <p className="mt-0.5 text-[15px] text-zinc-400">A IA preenche tudo. Dá para mandar vários.</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="press flex h-14 items-center justify-center gap-2.5 rounded-xl bg-accent text-base font-semibold text-white"
            >
              <ImageIcon className="h-5 w-5" />
              Galeria
            </button>
            <button
              type="button"
              onClick={() => cameraInput.current?.click()}
              className="press flex h-14 items-center justify-center gap-2.5 rounded-xl bg-background/70 text-base font-semibold text-foreground"
            >
              <Camera className="h-5 w-5" />
              Câmera
            </button>
          </div>
          {quotaLine && <div className="text-center">{quotaLine}</div>}
        </div>
      );

    return (
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <ImageIcon size={18} className={cn("flex-none", dragging ? "text-accent-text" : "text-ink2")} />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold">{dragging ? "Solte para ler o bilhete" : "Cole o print com Ctrl+V"}</p>
            <p className="text-[12px] text-ink3">
              {dragging ? "Uma aposta por imagem" : "ou arraste: a IA preenche o resto"}
            </p>
          </div>
          <button type="button" onClick={() => fileInput.current?.click()} className={DK_SECONDARY}>
            Escolher
          </button>
        </div>
        {/* Legenda da casa, como no Telegram (opcional). */}
        <input
          type="text"
          value={caption}
          onChange={(e) => onCaptionChange(e.target.value)}
          placeholder="Casa do bilhete (opcional, ex.: kto)"
          aria-label="Casa de apostas do bilhete"
          className="h-8 w-full rounded-lg border border-line bg-background px-2.5 text-[12px] outline-none placeholder:text-ink3 focus:border-accent"
        />
        {!dragging && quotaLine}
      </div>
    );
  };

  return (
    <>
      <div
        {...dropZone}
        className={cn(
          "rounded-xl border p-3 transition-colors",
          variant === "mobile" && "rounded-2xl p-5",
          dragging
            ? "border-accent bg-accent/10"
            : variant === "mobile"
              ? "border-accent/35 bg-accent/[0.08]"
              : status === "done"
                ? "border-transparent bg-soft"
                : "border-foreground/25",
          status === "error" && !dragging && "border-warning/40",
        )}
      >
        {body()}
        {inputs}
      </div>

      {zoom && preview && (
        <div
          role="dialog"
          aria-label="Print do bilhete"
          onClick={() => setZoom(false)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-6"
        >
          <img
            src={preview.url}
            alt="Print do bilhete"
            className="max-h-full max-w-full rounded-xl object-contain"
          />
        </div>
      )}
    </>
  );
}
