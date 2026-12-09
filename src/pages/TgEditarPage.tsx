import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { houseDisplayName } from "@/lib/format";
import { HouseAvatar } from "@/components/ui/house-avatar";
import { CasaSheet } from "@/components/apostas/CasaSheet";
import { SheetSelectField } from "@/components/apostas/SheetSelectField";
import {
  loadTelegramWebApp,
  telegramInitData,
  type TelegramWebApp,
} from "@/lib/telegram-webapp";
import {
  editTip,
  getTipForEdit,
  type TipWebAppChanges,
  type TipWebAppView,
} from "@/api/routes/tip-webapp";

// "1,95" ou "1.95" → 1.95; vazio ou lixo → null.
function parseDecimal(value: string): number | null {
  const n = Number(value.trim().replace(",", "."));
  return value.trim() && Number.isFinite(n) ? n : null;
}

const asInput = (n: number | null) => (n === null ? "" : String(n).replace(".", ","));

type State =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; tip: TipWebAppView };

/**
 * Mini App do ✏️ Editar da cópia da tip no Telegram: troca odd, limite e casa
 * da mensagem, como o prompt de texto do bot. Abre dentro do Telegram, sem o
 * login do site: quem prova quem é o usuário é o initData do Telegram.
 * Editar não grava aposta: o Planilhar continua sendo o passo que grava.
 */
export default function TgEditarPage() {
  const [params] = useSearchParams();
  const tipId = Number(params.get("tip"));
  const [webApp, setWebApp] = useState<TelegramWebApp | null>(null);
  const [initData, setInitData] = useState("");
  const [state, setState] = useState<State>({ kind: "loading" });

  const [odd, setOdd] = useState("");
  const [limit, setLimit] = useState("");
  const [houseId, setHouseId] = useState<number | null>(null);
  const [casaOpen, setCasaOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let alive = true;
    loadTelegramWebApp().then(async (tg) => {
      if (!alive) return;
      tg?.ready();
      tg?.expand();
      setWebApp(tg);
      const data = telegramInitData(tg);
      setInitData(data);
      if (!data) {
        setState({ kind: "error", message: "Abra esta tela pelo botão ✏️ da tip no Telegram." });
        return;
      }
      if (!Number.isInteger(tipId) || tipId <= 0) {
        setState({ kind: "error", message: "Link sem a tip. Toque de novo no ✏️." });
        return;
      }
      try {
        const tip = await getTipForEdit(tipId, data);
        if (!alive) return;
        setOdd(asInput(tip.odd));
        setLimit(asInput(tip.limit));
        setHouseId(tip.houseId);
        setState({ kind: "ready", tip });
      } catch (e) {
        if (alive) setState({ kind: "error", message: (e as Error).message });
      }
    });
    return () => {
      alive = false;
    };
  }, [tipId]);

  const tip = state.kind === "ready" ? state.tip : null;
  const houseName = tip?.houseOptions.find((h) => h.id === houseId)?.name ?? null;

  // Só vai o que mudou: campo intocado não reescreve a linha do card.
  const changes = useMemo<TipWebAppChanges>(() => {
    if (!tip) return {};
    const out: TipWebAppChanges = {};
    const newOdd = parseDecimal(odd);
    const newLimit = parseDecimal(limit);
    if (newOdd !== null && newOdd !== tip.odd) out.odd = newOdd;
    if (tip.limit !== null && newLimit !== null && newLimit !== tip.limit) out.limit = newLimit;
    if (houseName && houseId !== tip.houseId) out.house = houseName;
    return out;
  }, [tip, odd, limit, houseId, houseName]);

  const oddInvalid = odd.trim() !== "" && (parseDecimal(odd) ?? 0) <= 1;
  const limitInvalid = limit.trim() !== "" && (parseDecimal(limit) ?? 0) <= 0;
  const nothingChanged = Object.keys(changes).length === 0;

  async function save() {
    if (!tip || nothingChanged || oddInvalid || limitInvalid) return;
    setSaving(true);
    setSaveError(null);
    try {
      const result = await editTip(tip.tipId, initData, changes);
      setState({ kind: "ready", tip: { ...tip, ...changes, houseId, text: result.text } });
      setSaved(true);
      webApp?.HapticFeedback?.notificationOccurred("success");
      // Dentro do Telegram volta pra conversa, onde a mensagem já mudou.
      if (webApp) setTimeout(() => webApp.close(), 700);
    } catch (e) {
      setSaveError((e as Error).message);
      webApp?.HapticFeedback?.notificationOccurred("error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-dvh bg-background px-4 pt-5 pb-8 max-w-md mx-auto">
      <h1 className="text-lg font-semibold">✏️ Editar tip</h1>

      {state.kind === "loading" && (
        <div className="mt-5 space-y-3" role="status" aria-label="Carregando">
          <Skeleton className="h-28 w-full rounded-lg" />
          <Skeleton className="h-11 w-full" delay={60} />
          <Skeleton className="h-11 w-full" delay={120} />
        </div>
      )}

      {state.kind === "error" && (
        <p className="mt-5 rounded-lg border border-danger/40 bg-danger/10 px-3 py-3 text-sm">
          {state.message}
        </p>
      )}

      {tip && (
        <form
          className="mt-4 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <pre className="whitespace-pre-wrap break-words rounded-lg border border-foreground/10 bg-card px-3 py-2.5 font-sans text-[13px] leading-relaxed text-muted-foreground">
            {tip.text}
          </pre>

          {/* Mesmo campo e sheet de Casa do formulário de aposta no celular. */}
          <div className="space-y-1.5">
            <Label>🏠 Casa</Label>
            <SheetSelectField
              summary={houseName ? houseDisplayName(houseName) : (tip.house ?? "")}
              placeholder="Selecionar"
              leading={houseName ? <HouseAvatar name={houseName} size="sm" /> : undefined}
              onOpen={() => setCasaOpen(true)}
            />
          </div>
          <CasaSheet
            nested={false}
            multiple={false}
            open={casaOpen}
            onOpenChange={setCasaOpen}
            houses={tip.houseOptions}
            houseIds={houseId !== null ? [houseId] : []}
            onChange={(ids) => setHouseId(ids[0] ?? null)}
            counts={tip.houseCounts}
          />

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="tg-odd">🏷 Odd</Label>
              <Input
                id="tg-odd"
                inputMode="decimal"
                autoComplete="off"
                value={odd}
                onChange={(e) => setOdd(e.target.value)}
                aria-invalid={oddInvalid}
                className={cn(oddInvalid && "border-danger")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tg-limit">🚦 Limite (R$)</Label>
              <Input
                id="tg-limit"
                inputMode="decimal"
                autoComplete="off"
                value={limit}
                onChange={(e) => setLimit(e.target.value)}
                disabled={tip.limit === null}
                placeholder={tip.limit === null ? "sem limite" : undefined}
                aria-invalid={limitInvalid}
                className={cn(limitInvalid && "border-danger")}
              />
            </div>
          </div>

          {(oddInvalid || limitInvalid) && (
            <p className="text-sm text-danger">
              {oddInvalid ? "A odd precisa ser maior que 1." : "O limite precisa ser maior que zero."}
            </p>
          )}
          {saveError && <p className="text-sm text-danger">{saveError}</p>}
          {saved && <p className="text-sm text-success">✅ Tip atualizada no Telegram.</p>}

          <Button
            type="submit"
            size="lg"
            className="w-full"
            loading={saving}
            disabled={nothingChanged || oddInvalid || limitInvalid}
          >
            {saving ? "Salvando…" : "Salvar"}
          </Button>
          <p className="text-xs text-muted-foreground">
            A recomendação de aposta é refeita pela sua banca. Para gravar a aposta, use o Planilhar na mensagem.
          </p>
        </form>
      )}
    </main>
  );
}
