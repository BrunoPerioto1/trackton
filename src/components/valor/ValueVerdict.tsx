import { CheckCircle, WarningCircle, XCircle } from "@phosphor-icons/react";
import type { ValueResult } from "@/api/routes/post-check-value";
import { evaluateOdd } from "@/lib/odd-calc";
import { formatKickoff, formatMoney, formatOdd, formatPercent, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const META = {
  ok: { icon: CheckCircle, title: "Vale", tone: "text-success", box: "border-success/30 bg-success/[0.06]" },
  warn: { icon: WarningCircle, title: "No limite", tone: "text-warning", box: "border-warning/30 bg-warning/[0.06]" },
  bad: { icon: XCircle, title: "Não vale", tone: "text-danger", box: "border-danger/35 bg-danger/[0.07]" },
};

// EV acima disso quase sempre é print lido errado ou odd desatualizada.
const SUSPICIOUS_EV = 0.15;

// Estimativa não tem a precisão da terceira casa.
const short = (value: number) => value.toFixed(2);

/** Veredito da odd da casa contra a justa. Mudar só a odd refaz a conta aqui. */
export function ValueVerdict({
  result,
  market,
  fair,
  odd,
  bankroll,
  desktop = false,
  checkedAt,
}: {
  result: ValueResult;
  market: string;
  fair: number;
  odd: number;
  bankroll: number | null;
  desktop?: boolean;
  checkedAt?: number;
}) {
  const { estimated = false, marginOfError: margin } = result;
  const { edge } = evaluateOdd({ odd, fair, tipOdd: null, limit: null, bankroll });
  // Na estimada a stake sai da ponta alta da faixa: o erro do modelo não vira aposta.
  const high = estimated ? fair * (1 + margin) : fair;
  const { percent, stake } = evaluateOdd({ odd, fair: high, tipOdd: null, limit: null, bankroll });
  const kind = edge <= (estimated ? -margin : 0) ? "bad" : edge < margin ? "warn" : "ok";
  const { icon: Icon, tone, box } = META[kind];
  const title = estimated && kind === "warn" ? "Inconclusivo" : META[kind].title;

  const notes = [
    edge >= SUSPICIOUS_EV && "EV alto demais costuma ser print lido errado ou odd desatualizada. Confira jogo, linha e odd.",
    result.quotes !== null &&
      `A Pinnacle não tem essa linha: a justa saiu de ${result.quotes} preços de outras casas e pode errar uns ${formatPercent(result.marginOfError, { decimals: 0 })}.`,
    estimated && "A Pinnacle não vende essa combinação pronta: a justa foi estimada com o preço dela para cada seleção.",
    result.canPush && "Essa linha pode devolver a aposta: o EV real é um pouco menor.",
  ].filter((n): n is string => !!n);

  const rows: [string, string][] = [
    ["Odd justa", estimated ? `${short(fair * (1 - margin))} a ${short(high)}` : formatOdd(fair)],
    ["Odd da casa", formatOdd(odd)],
    ["EV", formatPercent(edge, { signed: true })],
  ];
  if (percent > 0) rows.push(["Parte da banca (¼ de Kelly)", formatPercent(percent / 100, { decimals: 2 })]);

  if (desktop) {
    const comma = (n: number) => formatOdd(n).replace(".", ",");
    const heading = kind === "ok" ? "Vale a pena" : title;
    const why =
      percent <= 0
        ? `A casa paga ${comma(odd)}, e só compensa acima de ${estimated ? short(high).replace(".", ",") : comma(fair)}`
        : kind === "warn"
          ? "A vantagem cabe no erro da referência"
          : "A casa paga mais do que a odd justa";
    return (
      <section aria-live="polite">
        <div className={cn("flex flex-wrap items-center justify-between gap-4 rounded-xl px-6 py-5", kind === "warn" ? "bg-warn-soft" : kind === "ok" ? "bg-success/10" : "bg-danger/10")}>
          <div className="min-w-0">
            <h2 className={cn("flex items-center gap-2 text-[22px] font-semibold", tone)}>
              <Icon size={20} /> {heading}
            </h2>
            <p className="mt-0.5 text-[13px] text-ink2">{why}</p>
          </div>
          {percent > 0 && (
            <div className="text-right">
              <p className="text-[12px] text-ink3">Aposte</p>
              <p className="text-[30px] font-semibold leading-tight tabular-nums">{stake !== null ? formatMoney(stake) : "—"}</p>
            </div>
          )}
        </div>
        {percent > 0 && stake === null && <p className="mt-2 text-[12px] text-ink3">Defina sua banca em Configurações para ver o valor em reais.</p>}

        <dl className="mt-6 border-b border-line">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-4 border-b border-line py-3 text-[13px] last:border-b-0">
              <dt className="text-ink3">{label}</dt>
              <dd className={cn("font-semibold tabular-nums", label === "EV" && edge > 0 && "text-success")}>{label.startsWith("Odd") ? value.replace(/\./g, ",") : value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-5 text-[13px]">
          <p className="text-ink2">{result.matches.length > 1 ? "Jogos encontrados" : "Jogo encontrado"}, confira se é o do print</p>
          {result.matches.map((m) => (
            <p key={`${m.home}${m.startsAt}`} className="mt-1 font-semibold">
              {m.home} x {m.away} <span className="ml-1.5 font-normal tabular-nums text-ink3">{formatKickoff(m.startsAt)}</span>
            </p>
          ))}
        </div>

        {estimated && (
          <div className="mt-4 text-[13px]">
            <p className="text-ink2">Seleções lidas, confira se não falta nenhuma</p>
            {market.split(" / ").map((leg, i) => <p key={i} className="mt-1 font-medium">{leg}</p>)}
          </div>
        )}

        <div className="mt-5 max-w-[560px] space-y-2 text-[13px] leading-relaxed text-ink3">
          {result.quotes === null && !estimated && (
            <p>A odd justa vem da Pinnacle, sem a margem da casa. Se o jogo ou a linha não forem os do print, corrija ao lado e calcule de novo.</p>
          )}
          {notes.map((note) => <p key={note}>{note}</p>)}
          {!!checkedAt && <p>Odds consultadas às {formatTime(checkedAt)}. Elas mudam rápido.</p>}
        </div>
      </section>
    );
  }

  return (
    <section aria-live="polite" className={cn("space-y-4 rounded-2xl border p-5", box)}>
      <div className="space-y-1">
        <h2 className={cn("flex items-center gap-2 text-2xl font-semibold tracking-tight", tone)}>
          <Icon size={26} weight="fill" />
          {title}
        </h2>
        <p className="text-sm text-zinc-300">
          {percent <= 0
            ? `A casa paga ${formatOdd(odd)}, e só compensa acima de ${estimated ? short(high) : formatOdd(fair)}.`
            : stake !== null
              ? <>Aposte <strong className="font-semibold tabular-nums text-foreground">{formatMoney(stake)}</strong>{kind === "warn" && ", ou pule: a vantagem cabe no erro da referência"}.</>
              : "Defina sua banca em Configurações para ver o valor em reais."}
        </p>
      </div>

      <dl className="divide-y divide-border border-y border-border text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="text-zinc-400">{label}</dt>
            <dd className="font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="space-y-1 text-sm">
        <p className="text-zinc-400">{result.matches.length > 1 ? "Jogos encontrados" : "Jogo encontrado"}, confira se é o do print:</p>
        {result.matches.map((m) => (
          <p key={`${m.home}${m.startsAt}`} className="font-medium">
            {m.home} x {m.away} <span className="font-normal tabular-nums text-zinc-400">{formatKickoff(m.startsAt)}</span>
          </p>
        ))}
      </div>

      {estimated && (
        <div className="space-y-1 text-sm">
          <p className="text-zinc-400">Seleções lidas, confira se não falta nenhuma:</p>
          {market.split(" / ").map((leg, i) => (
            <p key={i} className="font-medium">{leg}</p>
          ))}
        </div>
      )}

      {notes.map((note) => (
        <p key={note} className="max-w-prose text-[13px] leading-relaxed text-zinc-400">{note}</p>
      ))}
    </section>
  );
}
