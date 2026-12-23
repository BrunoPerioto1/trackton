import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ArrowsClockwise, Camera, CircleNotch, Image as ImageIcon } from "@phosphor-icons/react";
import { checkValue } from "@/api/routes/post-check-value";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ValueVerdict } from "@/components/valor/ValueVerdict";
import { ValorDesktop } from "@/components/valor/desktop/ValorDesktop";
import { useIsMobile } from "@/hooks/use-mobile";
import { pickImages, useBetSlipScan } from "@/hooks/apostas/use-bet-slip-scan";
import { useMe } from "@/hooks/queries/use-me";
import { formatTime, parsePtBrNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

const SPORTS = ["Futebol", "Basquete", "Futebol Americano", "Hóquei", "Handebol", "Vôlei"];
const EMPTY = { game: "", sport: "", market: "", odd: "" };
const SUBTITLE = "Mande o print e veja a odd justa";

const sameSport = (a: string, b: string) => a.localeCompare(b, "pt-BR", { sensitivity: "base" }) === 0;

/**
 * "Essa odd vale?" A IA lê o print, a API acha a odd justa e a conta de EV e
 * stake é feita aqui: mudar só a odd não gasta outra consulta. Nada é salvo.
 */
export default function ValorPage() {
  const { me } = useMe();
  const isMobile = useIsMobile();
  const bankroll = me?.stake != null ? Number(me.stake) : null;
  const scan = useBetSlipScan();
  const check = useMutation({ mutationFn: checkValue });
  const [form, setForm] = useState(EMPTY);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  const odd = parsePtBrNumber(form.odd);
  const validOdd = Number.isFinite(odd) && odd > 1;
  const complete = !!(form.game.trim() && form.sport && form.market.trim() && validOdd);
  const reading = scan.status === "reading";
  const busy = reading || check.isPending;
  const asked = check.variables;
  // Jogo, esporte ou mercado mudou depois da consulta: a justa na tela é de outra aposta.
  const stale = !!asked && (asked.game !== form.game || asked.sport !== form.sport || asked.market !== form.market);
  const result = check.data && !stale ? check.data : null;

  const set = (patch: Partial<typeof EMPTY>) => setForm((f) => ({ ...f, ...patch }));

  const read = async (files: File[]) => {
    if (!files.length || busy) return;
    check.reset();
    setForm(EMPTY);
    const slip = await scan.scan(files[0]);
    if (!slip) return;
    const sport = SPORTS.find((s) => sameSport(s, slip.sport ?? "")) ?? slip.sport ?? "";
    const next = { game: slip.event ?? "", sport, market: slip.market ?? "", odd: slip.odd?.toString() ?? "" };
    setForm(next);
    if (next.game && next.sport && next.market && slip.odd && slip.odd > 1) check.mutate({ ...next, odd: slip.odd });
  };

  // Ctrl+V em qualquer lugar da tela; colar texto num campo segue normal.
  const readRef = useRef(read);
  useEffect(() => {
    readRef.current = read;
  });
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files = pickImages(e.clipboardData);
      if (!files.length) return;
      e.preventDefault();
      void readRef.current(files);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (complete && !busy) check.mutate({ game: form.game, sport: form.sport, market: form.market, odd });
  };

  const pickFrom = (e: React.ChangeEvent<HTMLInputElement>) => {
    void read(Array.from(e.target.files ?? []));
    e.target.value = "";
  };

  const missing = scan.status === "done" && !complete && !check.data;

  if (!isMobile) {
    const failed = check.isError && !stale;
    return (
      <MainLayout title="Valor">
        <ValorDesktop
          form={form}
          onForm={set}
          sports={SPORTS}
          preview={scan.preview?.url ?? null}
          reading={reading}
          scanError={scan.status === "error" ? scan.error : null}
          busy={busy}
          checking={check.isPending}
          complete={complete}
          checked={!!check.data && !stale}
          missing={missing}
          dragging={dragging}
          onDragging={setDragging}
          onDropFiles={(data) => void read(pickImages(data))}
          onPick={() => fileInput.current?.click()}
          onSubmit={submit}
          error={failed ? check.error.message : null}
          result={
            result?.fairOdd != null && validOdd ? (
              <ValueVerdict desktop result={result} market={form.market} fair={result.fairOdd} odd={odd} bankroll={bankroll && bankroll > 0 ? bankroll : null} checkedAt={check.submittedAt} />
            ) : result?.reason ? (
              <section className="rounded-xl bg-surface2 px-5 py-4">
                <h2 className="text-[15px] font-semibold">Sem cálculo</h2>
                <p className="mt-1 text-[13px] text-ink2">{result.reason}</p>
              </section>
            ) : null
          }
        />
        <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={pickFrom} />
      </MainLayout>
    );
  }

  return (
    <MainLayout title="Valor" subtitle={SUBTITLE} mobileHeader={<PageHeader title="Valor" subtitle={SUBTITLE} />}>
      <div className="grid max-w-5xl gap-6 lg:grid-cols-2 lg:items-start">
        <div className="space-y-6">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void read(pickImages(e.dataTransfer));
            }}
            className={cn(
              "space-y-4 rounded-2xl border p-5 transition-colors",
              dragging ? "border-accent bg-accent/10" : "border-border bg-card shadow-card",
            )}
          >
            {scan.preview && (
              <img src={scan.preview.url} alt="Print enviado" className="max-h-72 w-full rounded-xl bg-background object-contain" />
            )}
            {reading ? (
              <p role="status" className="flex items-center gap-2 text-sm font-medium">
                <CircleNotch size={18} className="animate-spin text-accent-text" /> Lendo o bilhete…
              </p>
            ) : scan.status === "error" ? (
              <p role="alert" className="text-sm text-warning">{scan.error}</p>
            ) : (
              !scan.preview && (
                <div className="space-y-1">
                  <p className="text-lg font-semibold leading-tight">Mande o print do bilhete</p>
                  <p className="text-sm text-zinc-400">
                    Toque na odd na casa para ela entrar no bilhete, sem confirmar.
                    <span className="hidden sm:inline"> Cole com Ctrl+V, arraste ou escolha.</span>
                  </p>
                </div>
              )
            )}
            <div className="grid grid-cols-2 gap-3 sm:flex">
              <Button size="lg" variant={scan.preview ? "secondary" : "primary"} disabled={busy} onClick={() => fileInput.current?.click()}>
                <ImageIcon /> {scan.preview ? "Outro print" : "Escolher print"}
              </Button>
              <Button size="lg" variant="secondary" className="sm:hidden" disabled={busy} onClick={() => cameraInput.current?.click()}>
                <Camera /> Câmera
              </Button>
            </div>
            <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={pickFrom} />
            <input ref={cameraInput} type="file" accept="image/*" capture="environment" className="hidden" onChange={pickFrom} />
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="valor-jogo">Jogo</Label>
              <Input id="valor-jogo" placeholder="Ex: Palmeiras x Flamengo" value={form.game} disabled={busy} onChange={(e) => set({ game: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="valor-mercado">Mercado</Label>
              <Input id="valor-mercado" placeholder="Ex: Mais de 2.5 - Total de gols" value={form.market} disabled={busy} onChange={(e) => set({ market: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="valor-esporte">Esporte</Label>
                <Select value={form.sport} disabled={busy} onValueChange={(sport) => set({ sport })}>
                  <SelectTrigger id="valor-esporte" className="min-h-[44px] sm:min-h-[36px]">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {form.sport && !SPORTS.includes(form.sport) && <SelectItem value={form.sport}>{form.sport}</SelectItem>}
                    {SPORTS.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="valor-odd">Odd da casa</Label>
                <Input id="valor-odd" inputMode="decimal" placeholder="0.00" className="tabular-nums" value={form.odd} disabled={busy} onChange={(e) => set({ odd: e.target.value })} />
              </div>
            </div>
            {missing && <p className="text-sm text-warning">A leitura ficou incompleta. Preencha o que falta e calcule.</p>}
            <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={!complete || busy} loading={check.isPending}>
              {!check.isPending && check.data && !stale && <ArrowsClockwise />}
              {check.isPending ? "Buscando a odd justa…" : check.data && !stale ? "Consultar de novo" : "Calcular odd justa"}
            </Button>
          </form>
        </div>

        {/* No celular o resultado vem antes do print e dos campos. */}
        <div className={cn("space-y-3", (result || check.isError) && "order-first lg:order-none")}>
          {check.isError && !stale ? (
            <p role="alert" className="rounded-2xl border border-warning/30 bg-warning/[0.06] p-5 text-sm text-warning">{check.error.message}</p>
          ) : result?.fairOdd != null && validOdd ? (
            <>
              <ValueVerdict result={result} market={form.market} fair={result.fairOdd} odd={odd} bankroll={bankroll && bankroll > 0 ? bankroll : null} />
              <p className="text-xs text-zinc-500">Odds consultadas às {formatTime(check.submittedAt)}. Elas mudam rápido.</p>
            </>
          ) : result?.reason ? (
            <section className="space-y-1 rounded-2xl border border-border bg-card p-5 shadow-card">
              <h2 className="text-lg font-semibold">Sem cálculo</h2>
              <p className="max-w-prose text-sm text-zinc-400">{result.reason}</p>
            </section>
          ) : null}
        </div>
      </div>
    </MainLayout>
  );
}
