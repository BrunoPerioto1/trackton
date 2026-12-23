import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle, Warning } from "@phosphor-icons/react";
import { DeskError } from "@/components/desktop/kit";
import { DK_CARD } from "@/components/desktop/styles";
import { RefreshButton } from "@/components/ui/refresh-button";
import { buildGroups } from "@/components/admin/PipelineHealth";
import { useAdminOverview } from "@/hooks/queries/use-admin";
import { formatSaoPaulo, isAlert, type HealthLevel } from "@/lib/admin-health";
import { cn } from "@/lib/utils";
import { AdminLayout } from "./AdminLayout";
import { PipelineSkeleton } from "./AdminSkeleton";

const TONE: Record<HealthLevel, string> = { ok: "", neutral: "", warn: "text-warning", bad: "text-danger" };
const LABELS: Record<string, string> = { "Sem entrega (24h)": "Sem entrega em 24h", Eventos: "Jogos futuros", Resultados: "Placares" };
const DESCRIPTIONS: Record<string, string> = {
  Entrada: "do Telegram até o privado de cada um",
  Coleta: "jogos e placares do SofaScore",
  "Liquidação": "propostas do motor para as suas apostas",
};

/** A frase da faixa de cima: o mesmo número do card, dito por extenso. */
function sentence(card: { label: string; value: string; unit?: string; hint: string }) {
  const age = `${card.value} ${card.unit ?? ""}`.trim();
  const one = card.value === "1";
  switch (card.label) {
    case "Última tip":
      return `Nenhuma tip nova há ${age}`;
    case "Sem entrega (24h)":
      return `${age} sem entrega: ${card.hint}`;
    case "Última entrega":
      return `Nada entregue há ${age}`;
    case "Eventos":
      return `Jogos futuros sem coleta há ${age}`;
    case "Resultados":
      return `Placares coletados há ${age}`;
    case "Sem resultado":
      return `${card.value} ${one ? "jogo com aposta já começou e está" : "jogos com aposta já começaram e estão"} sem resultado`;
    case "Sem sugestão":
      return `${card.value} ${one ? "aposta tem" : "apostas têm"} placar e o motor não opinou`;
    case "Indecisas":
      return `${card.value} ${one ? "aposta que" : "apostas que"} o motor não conseguiu decidir`;
    default:
      return `${card.label}: ${age}`;
  }
}

export function PipelineDesktop() {
  const { data, isPending, isError, isFetching, dataUpdatedAt, refetch } = useAdminOverview();
  const groups = data ? buildGroups(data) : [];
  const alerts = groups
    .flatMap((g) => g.cards.filter((c) => isAlert(c.level)).map((card) => ({ card, group: g.title })))
    .sort((a, b) => Number(b.card.level === "bad") - Number(a.card.level === "bad"));

  return (
    <AdminLayout
      actions={
        <>
          <RefreshButton onRefresh={() => void refetch()} isFetching={isFetching} updatedAt={dataUpdatedAt} label="Atualizar pipeline" />
        </>
      }
    >
      {isPending ? (
        <PipelineSkeleton />
      ) : isError || !data ? (
        <DeskError onRetry={() => void refetch()} />
      ) : (
        <>
          <section className={cn(DK_CARD, "overflow-hidden")} aria-label="Pontos para olhar">
            <h2 className="flex h-[50px] items-center gap-2.5 px-6 text-[15px] font-semibold">
              {alerts.length ? <Warning size={16} className="text-warning" /> : <CheckCircle size={16} className="text-success" />}
              {alerts.length ? `${alerts.length} ${alerts.length === 1 ? "ponto" : "pontos"} para olhar` : "Tudo rodando"}
            </h2>
            {alerts.map(({ card, group }) => (
              <div key={card.label} className="flex min-h-[42px] items-center gap-3 border-t border-line px-6 py-2">
                <span className={cn("size-[7px] shrink-0 rounded-full", card.level === "bad" ? "bg-danger" : "bg-warning")} />
                <span className="min-w-0 flex-1 text-[14px]">{sentence(card)}</span>
                <span className="shrink-0 text-[12px] text-ink3">{group.toLowerCase()}</span>
              </div>
            ))}
          </section>

          {groups.map((group) => (
            <section key={group.title} className={cn(DK_CARD, "grid grid-cols-[200px_repeat(3,minmax(0,1fr))] divide-x divide-line xl:grid-cols-[240px_repeat(3,minmax(0,1fr))]")} aria-label={group.title}>
              <div className="flex flex-col justify-center px-6 py-4">
                <h2 className="text-[15px] font-semibold">{group.title}</h2>
                <p className="mt-1 text-[12px] leading-snug text-ink3">{DESCRIPTIONS[group.title] ?? group.description}</p>
              </div>
              {group.cards.map((card) => (
                <div key={card.label} className="flex min-h-[104px] min-w-0 flex-col justify-center px-6 py-3">
                  <span className="text-[13px] text-ink2">{LABELS[card.label] ?? card.label}</span>
                  <span className={cn("mt-1.5 text-[22px] font-semibold leading-7 tabular-nums", TONE[card.level])}>
                    {card.value} {card.unit}
                  </span>
                  <span className="mt-1 text-[12px] text-ink3">{card.hint}</span>
                  {card.detailsTo && (
                    <Link to={card.detailsTo} className="mt-1 inline-flex items-center gap-1 text-[12px] text-accent-text hover:underline">
                      ver quais <ArrowRight size={11} />
                    </Link>
                  )}
                </div>
              ))}
            </section>
          ))}
        </>
      )}
    </AdminLayout>
  );
}
