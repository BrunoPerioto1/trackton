import { CheckCircle, WarningCircle, XCircle } from "@phosphor-icons/react";
import type { ValueResult } from "@/api/routes/post-check-value";
import { evaluateOdd } from "@/lib/odd-calc";
import { formatKickoff, formatMoney, formatOdd, formatPercent } from "@/lib/format";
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
}: {
  result: ValueResult;
  market: string;
  fair: number;
  odd: number;
  bankroll: number | null;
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
