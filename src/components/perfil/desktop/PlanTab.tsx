import { CheckCircle, FileCsv, PaperPlaneTilt, Scan, Sparkle, type Icon } from "@phosphor-icons/react";
import { DK_CARD, DK_PRIMARY, DK_SECONDARY } from "@/components/desktop/styles";
import { cn } from "@/lib/utils";
import { Card } from "./parts";

const ROWS: { icon: Icon; name: string; free: (ai: number) => string; pro: string }[] = [
  { icon: Scan, name: "Leitura de print e áudio", free: (ai) => `${ai} por dia`, pro: "sem limite" },
  { icon: CheckCircle, name: "Conferência pelo placar", free: () => "manual", pro: "sugerida" },
  { icon: FileCsv, name: "Baixar CSV", free: () => "não tem", pro: "tem" },
  { icon: PaperPlaneTilt, name: "Planilhar tips do grupo", free: () => "não tem", pro: "tem" },
];

const TAGS = { warn: "bg-warn-soft text-warning", accent: "bg-soft text-accent-text", neutral: "bg-surface2 text-ink2" };

/** O estado do plano: título grande, selo, a ação à direita e a barra do período. */
export function PlanStatus({ tag, tone, title, sub, bar, children, action }: {
  tag: string;
  tone: keyof typeof TAGS;
  title: string;
  sub: string;
  bar: { pct: number; from: string; to: string } | null;
  action: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <section className={cn(DK_CARD, "p-6")}>
      <h2 className="text-[15px] font-semibold">Seu plano</h2>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-3">
            <span className="text-[24px] font-semibold tabular-nums">{title}</span>
            <span className={cn("rounded-md px-2 py-0.5 text-[12px] font-medium", TAGS[tone])}>{tag}</span>
          </p>
          <p className="mt-1 max-w-[520px] text-[13px] text-ink2">{sub}</p>
        </div>
        {action}
      </div>
      {bar && (
        <div className="mt-4">
          <div className="h-[5px] overflow-hidden rounded-full bg-surface2" role="presentation">
            <div className={cn("h-full rounded-full", tone === "warn" ? "bg-warning" : tone === "accent" ? "bg-accent-text" : "bg-ink3")} style={{ width: `${bar.pct}%` }} />
          </div>
          <div className="mt-2 flex justify-between text-[12px] text-ink3">
            <span>{bar.from}</span>
            <span>{bar.to}</span>
          </div>
        </div>
      )}
      {children}
    </section>
  );
}

export function PlanCompare({ aiLimit }: { aiLimit: number }) {
  return (
    <Card id="plan-compare" title="O que muda no Grátis" description="Apostas, dashboard e saldo por casa continuam.">
      <table className="w-full text-left text-[13px]">
        <thead>
          <tr className="border-b border-line text-[12px] text-ink3">
            <th className="pb-2 font-normal">Recurso</th>
            <th className="w-[120px] pb-2 font-normal">Grátis</th>
            <th className="w-[100px] pb-2 font-normal">Pro</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map(({ icon: RowIcon, name, free, pro }) => (
            <tr key={name} className="h-12 border-b border-line last:border-b-0">
              <td className="text-[14px]">
                <span className="flex items-center gap-3"><RowIcon size={15} className="text-ink3" aria-hidden /> {name}</span>
              </td>
              <td className="text-ink3">{free(aiLimit)}</td>
              <td className="font-semibold">{pro}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

export function SubscribeButton({ label, disabled, busy }: { label: string; disabled: boolean; busy: boolean }) {
  return (
    <button type="submit" form="plan-subscribe" disabled={disabled} className={cn(DK_PRIMARY, "h-10 px-4")}>
      <Sparkle size={14} /> {busy ? "Abrindo o Mercado Pago…" : label}
    </button>
  );
}

export function CancelButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={cn(DK_SECONDARY, "h-10 px-4")}>Cancelar assinatura</button>
  );
}
