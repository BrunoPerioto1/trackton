import type React from "react";
import { CircleNotch, FolderOpen, Image as ImageIcon, Scales, WarningCircle } from "@phosphor-icons/react";
import { DK_CARD, DK_PRIMARY, DK_SECONDARY } from "@/components/desktop/styles";
import { DeskState } from "@/components/desktop/kit";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { VALOR_GRID, ValorResultSkeleton } from "./ValorSkeleton";

export interface ValorForm {
  game: string;
  sport: string;
  market: string;
  odd: string;
}

const FIELD = "h-10 w-full rounded-lg border border-line bg-background px-3 text-[13px] text-foreground outline-none placeholder:text-ink3 focus:border-accent disabled:opacity-60";

function Label({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5 text-[12px] text-ink2">
      {text}
      {children}
    </label>
  );
}

export function ValorDesktop({
  form,
  onForm,
  sports,
  preview,
  reading,
  scanError,
  busy,
  checking,
  complete,
  checked,
  missing,
  dragging,
  onDragging,
  onDropFiles,
  onPick,
  onSubmit,
  result,
  error,
}: {
  form: ValorForm;
  onForm: (patch: Partial<ValorForm>) => void;
  sports: string[];
  preview: string | null;
  reading: boolean;
  scanError: string | null;
  busy: boolean;
  checking: boolean;
  complete: boolean;
  /** Já há resposta pra o que está nos campos. */
  checked: boolean;
  missing: boolean;
  dragging: boolean;
  onDragging: (value: boolean) => void;
  onDropFiles: (data: DataTransfer) => void;
  onPick: () => void;
  onSubmit: (e: React.FormEvent) => void;
  /** O veredito (ou "sem cálculo"), já montado. */
  result: React.ReactNode;
  error: string | null;
}) {
  return (
    <div className={VALOR_GRID}>
      <div className={cn(DK_CARD, "p-6")}>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            onDragging(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            onDragging(false);
            onDropFiles(e.dataTransfer);
          }}
          className={cn(
            "flex min-h-[164px] flex-col items-center justify-center gap-2 rounded-xl border px-4 py-4 text-center",
            dragging ? "border-accent bg-soft" : "border-foreground/40",
          )}
        >
          {preview ? (
            <img src={preview} alt="Print enviado" className="max-h-56 w-full rounded-lg bg-background object-contain" />
          ) : (
            !reading && <ImageIcon size={22} className="text-ink2" aria-hidden="true" />
          )}
          {reading ? (
            <p role="status" className="flex items-center gap-2 text-[13px] font-medium">
              <CircleNotch size={16} className="animate-spin text-accent-text" /> Lendo o bilhete…
            </p>
          ) : scanError ? (
            <p role="alert" className="text-[13px] text-warning">{scanError}</p>
          ) : (
            !preview && (
              <>
                <p className="text-[14px] font-semibold">Cole o print com Ctrl+V</p>
                <p className="text-[12px] text-ink3">ou arraste o arquivo para cá</p>
              </>
            )
          )}
          <button type="button" disabled={busy} onClick={onPick} className={cn(DK_SECONDARY, "mt-1")}>
            <FolderOpen size={14} /> {preview ? "Outro print" : "Escolher print"}
          </button>
        </div>

        <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-4">
          <Label text="Jogo">
            <input className={FIELD} placeholder="Ex: Palmeiras x Flamengo" value={form.game} disabled={busy} onChange={(e) => onForm({ game: e.target.value })} />
          </Label>
          <Label text="Mercado">
            <input className={FIELD} placeholder="Ex: Mais de 2.5 - Total de gols" value={form.market} disabled={busy} onChange={(e) => onForm({ market: e.target.value })} />
          </Label>
          <div className="grid grid-cols-2 gap-3">
            <Label text="Esporte">
              <Select value={form.sport} disabled={busy} onValueChange={(sport) => onForm({ sport })}>
                <SelectTrigger className="h-10 min-h-10 rounded-lg border-line bg-background text-[13px] sm:min-h-10 sm:text-[13px]">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {form.sport && !sports.includes(form.sport) && <SelectItem value={form.sport}>{form.sport}</SelectItem>}
                  {sports.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </Label>
            <Label text="Odd da casa">
              <input className={cn(FIELD, "tabular-nums")} inputMode="decimal" placeholder="0,00" value={form.odd} disabled={busy} onChange={(e) => onForm({ odd: e.target.value })} />
            </Label>
          </div>
          {missing && <p className="text-[12px] text-warning">A leitura ficou incompleta. Preencha o que falta e calcule.</p>}
          <button type="submit" disabled={!complete || busy} className={cn(DK_PRIMARY, "h-10 w-full justify-center")}>
            {checking ? <CircleNotch size={14} className="animate-spin" /> : <Scales size={14} />}
            {checking ? "Buscando a odd justa…" : checked ? "Consultar de novo" : "Calcular odd justa"}
          </button>
        </form>
      </div>

      <div className={cn(DK_CARD, "min-w-0 p-6 xl:p-9")}>
        {checking ? (
          <ValorResultSkeleton />
        ) : error ? (
          <p role="alert" className="flex gap-2.5 rounded-xl bg-warn-soft px-5 py-4 text-[13px] text-warning">
            <WarningCircle size={18} className="shrink-0" /> {error}
          </p>
        ) : (
          result ?? (
            <DeskState bare icon={<Scales size={22} />} title="Essa odd vale?" description="Mande o print ou preencha os campos. Nada é salvo." className="h-full" />
          )
        )}
      </div>
    </div>
  );
}
