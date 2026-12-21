import { useState } from "react";
import { Check, PencilSimple, XCircle } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useHouses } from "@/hooks/queries/use-houses";
import {
  TipAccountsConfirm,
  TipAccountsFields,
  TipContextLine,
  TipHouseChoice,
  TipOddField,
  TipStakeFields,
} from "./tip-planilhar-form";
import { useTipPlanilhar } from "./use-tip-planilhar";
import type { TipPlanilharInitial } from "./TipCardMobileItem";
import type { PlanilharTipDto, TipItem } from "@/api/routes/get-tips";
import { houseDisplayName } from "@/lib/format";

// Versão desktop do "Conseguiu apostar?": diálogo centrado e estreito. O
// bottom sheet aqui esticava os botões de ponta a ponta do monitor e jogava a
// pergunta pro rodapé — a decisão é curta e cabe numa caixa.
export function TipPlanilharDialog({
  tip,
  initial,
  open,
  onOpenChange,
  onConfirm,
  onDismiss,
  busy,
}: {
  tip: TipItem;
  initial?: TipPlanilharInitial;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (overrides: PlanilharTipDto) => void;
  onDismiss: () => void;
  busy: boolean;
}) {
  const houses = useHouses();
  const form = useTipPlanilhar(tip, initial);
  const [confirming, setConfirming] = useState(false);
  const casa = form.houseOptions[form.houseOption];
  const casaNome = houses.find((h) => h.id === form.houseIds[0])?.name ?? casa?.house ?? tip.house ?? null;
  // Múltiplas contas passa pelo modal de confirmação conta por conta.
  const planilhar = () => (form.split ? setConfirming(true) : onConfirm(form.overrides()));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Conseguiu apostar?</DialogTitle>
          <TipContextLine tip={tip} />
        </DialogHeader>

        <div className="space-y-3">
          <TipHouseChoice form={form} />
          <TipStakeFields tip={tip} form={form} />
          <TipAccountsFields form={form} tip={tip} busy={busy} onPlanOne={(id) => onConfirm(form.overridesFor(id))} />

          {form.editing && (
            <div className="space-y-3 border-t border-border pt-3">
              <TipOddField form={form} />
              <div className="space-y-1.5">
                <Label>Casa</Label>
                {/* Select nativo do app, como no formulário de aposta do
                    desktop — o CasaSheet é a resposta pro toque, não pro
                    mouse. */}
                <Select
                  disabled={form.partial}
                  value={form.houseIds[0]?.toString() ?? ""}
                  onValueChange={(v) => form.setHouseIds([Number(v)])}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={tip.house ? houseDisplayName(tip.house) : "Selecione"} />
                  </SelectTrigger>
                  <SelectContent>
                    {houses.map((h) => (
                      <SelectItem key={h.id} value={h.id.toString()}>
                        {h.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Button
            className="h-11 w-full border-transparent bg-success-solid text-white hover:bg-success-solid/90"
            disabled={!form.valid || busy}
            onClick={planilhar}
          >
            <Check size={16} weight="bold" />
            {busy
              ? "Planilhando…"
              : form.split
                ? `Planilhar em ${form.parts.length} contas`
                : "Planilhar e sair da fila"}
          </Button>

          <div className="flex gap-2">
            <Button
              className="flex-1 border-transparent bg-danger-solid text-white hover:bg-danger-solid/90 hover:text-white"
              disabled={busy}
              onClick={onDismiss}
            >
              <XCircle size={15} weight="bold" /> {form.partial ? "Não peguei" : "Caiu"}
            </Button>
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => form.setEditing((v) => !v)}
            >
              <PencilSimple size={15} weight="bold" /> Editar
            </Button>
          </div>

          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="w-full py-1 text-center text-xs text-zinc-500 hover:text-zinc-300"
          >
            Ainda não apostei — manter na fila
          </button>
        </div>
      </DialogContent>
      <TipAccountsConfirm
        form={form}
        houseName={casaNome}
        open={confirming}
        onOpenChange={setConfirming}
        busy={busy}
        onConfirm={() => {
          setConfirming(false);
          onConfirm(form.overrides());
        }}
      />
    </Dialog>
  );
}
