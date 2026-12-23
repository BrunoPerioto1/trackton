import { useState } from "react";
import {
  useCreateAdminScanner,
  useUpdateAdminScanner,
  type ScannerTarget,
} from "@/hooks/queries/use-admin";
import { useSports } from "@/hooks/queries/use-sports";
import { actionToast } from "@/lib/action-toast";
import { getErrorMessage } from "@/lib/api-error";
import { formatSaoPaulo } from "@/lib/admin-health";
import { collectSummary, hasProblem, nameFromUrl, parseTournamentId, sportFromUrl } from "@/lib/scanner";
import type { ScannerFlag, ScannerTournament } from "@/api/routes/get-admin";
import { formatInt } from "@/lib/format";

export const FLAGS: { key: ScannerFlag; label: string; short: string; hint: string }[] =
  [
    {
      key: "isActive",
      label: "Coleta",
      short: "Coleta",
      hint: "Busca os próximos jogos (é o que casa a aposta com o jogo)",
    },
    {
      key: "statistics",
      label: "Estatísticas",
      short: "Estatíst.",
      hint: "Depois do jogo: escanteios, chutes, cartões, faltas",
    },
    {
      key: "incidents",
      label: "Lances",
      short: "Lances",
      hint: "Depois do jogo: ordem dos gols, pênaltis, vermelhos",
    },
    {
      key: "lineups",
      label: "Jogadores",
      short: "Jogad.",
      hint: "Depois do jogo: gols, assistências, chutes por jogador",
    },
  ];

// O results.py só busca dado extra de jogo de futebol com placar fechado: nos
// outros esportes essas três colunas não mudam nada, então nem aparecem.
export const FACTS_SPORT = "Futebol";

const FAILURE: Record<string, string> = {
  blocked: "bloqueio do SofaScore ou do proxy",
  error: "erro na coleta (ver log do Actions)",
};

const GAP_LABEL = {
  statistics: "Estatísticas do jogo",
  lineups: "Jogadores",
} as const;

/**
 * Selo da linha: no futebol, seção da amostra que veio inteira vazia. É o que
 * diz "a conferência automática não vai liquidar estes mercados nesta liga".
 * Fora do futebol nada é liquidado por estatística, então não há o que avisar.
 */
export function coverageWarning(t: ScannerTournament): string | null {
  if (t.sportName !== FACTS_SPORT || !t.coverageGaps.length) return null;
  return `Sem cobertura no SofaScore: ${t.coverageGaps.map((g) => GAP_LABEL[g]).join(" e ")}. A conferência automática não liquida esses mercados nesta liga (amostra de um jogo; veja em Cobertura de dados).`;
}

// Filtro de estado, combinado com o de esporte e com a busca.
export const STATUS_FILTERS = [
  { id: "active", label: "Ativas", test: (t: ScannerTournament) => t.isActive },
  {
    id: "paused",
    label: "Pausadas",
    test: (t: ScannerTournament) => !t.isActive,
  },
  {
    id: "empty",
    label: "Sem jogos",
    test: (t: ScannerTournament) =>
      t.isActive && t.lastCheckStatus === "ok" && t.lastEvents === 0,
  },
  {
    id: "problem",
    label: "Problemas",
    test: (t: ScannerTournament) => hasProblem(t),
  },
  {
    id: "coverage",
    label: "Sem cobertura",
    test: (t: ScannerTournament) => coverageWarning(t) !== null,
  },
] as const;
export type StatusId = (typeof STATUS_FILTERS)[number]["id"];

export function collectTitle(t: ScannerTournament): string | undefined {
  if (!t.isActive) return "Coleta desligada. Marque Coleta pra voltar a buscar.";
  if (t.lastCheckStatus === "invalid_id")
    return "O SofaScore não achou esse id. Confira o número no fim da URL do torneio.";
  if (t.lastCheckStatus === "blocked" || t.lastCheckStatus === "error") {
    return `Última tentativa ${formatSaoPaulo(t.lastCheckAt)}: ${FAILURE[t.lastCheckStatus]}. Última coleta válida: ${formatSaoPaulo(t.lastEventsAt)}.`;
  }
  if (t.lastCheckStatus === "ok" && t.lastEvents === 0) {
    return `Nenhum jogo nos próximos 30 dias: fora de temporada ou pausa no calendário. Coletado ${formatSaoPaulo(t.lastCheckAt)}.`;
  }
  if (t.lastCheckAt) return `Coletado ${formatSaoPaulo(t.lastCheckAt)}`;
  return "Competição nova. Entra na próxima coleta.";
}

export const gamesText = (rows: ScannerTournament[]) =>
  `${formatInt(collectSummary(rows).games)} jogos`;

export function useSetFlag() {
  const update = useUpdateAdminScanner();
  return (
    target: ScannerTarget,
    key: ScannerFlag,
    value: boolean,
    success?: string,
  ) =>
    update.mutate(
      { target, flags: { [key]: value } },
      {
        onSuccess: () => success && actionToast.success({ title: success }),
        onError: (err) =>
          actionToast.error({
            description: getErrorMessage(
              err,
              "Não foi possível salvar. A tela voltou ao estado anterior.",
            ),
          }),
      },
    );
}

/** "o id", "o id e o nome", "o id, o nome e o esporte". */
const joinPt = (parts: string[]) =>
  parts.length <= 1
    ? parts.join("")
    : `${parts.slice(0, -1).join(", ")} e ${parts.at(-1)}`;

/** Estado e regras do cadastro: os mesmos no form do desktop e na folha do celular. */
export function useNewTournament(
  existing: ScannerTournament[],
  onDone: (created: boolean) => void,
) {
  const create = useCreateAdminScanner();
  const sports = useSports();
  const [raw, setRaw] = useState("");
  const [name, setName] = useState("");
  const [sportId, setSportId] = useState("");
  const sportName = sports.find((s) => String(s.id) === sportId)?.name;
  const id = parseTournamentId(raw);
  const dup = id ? existing.find((t) => t.id === id) : undefined;
  const nameOk = name.trim().length >= 2;
  const ready = !!id && !dup && nameOk && !!sportId;

  const changeRaw = (value: string) => {
    setRaw(value);
    // Só sugere enquanto o nome não foi digitado à mão.
    if (!name || name === nameFromUrl(raw)) setName(nameFromUrl(value));
    const sport = sports.find((s) => s.name === sportFromUrl(value));
    if (sport) setSportId(String(sport.id));
  };

  const submit = () => {
    if (!ready || !id) return;
    create.mutate(
      { id, name: name.trim(), sportId: Number(sportId) },
      {
        onSuccess: () => {
          actionToast.success({
            title: `${name.trim()} cadastrada`,
            description: "Aguardando coleta: entra na próxima rodada.",
          });
          onDone(true);
        },
        onError: (err) =>
          actionToast.error({
            description: getErrorMessage(err, "Não foi possível cadastrar."),
          }),
      },
    );
  };

  const hint: ["info" | "warn" | "ok", string] = !raw.trim()
    ? [
        "info",
        "No sofascore.com, abra o torneio e copie a URL. O id é o número no fim, antes do #.",
      ]
    : !id
      ? ["warn", "Não achei o id. Cole a URL do torneio ou só o número."]
      : dup
        ? ["warn", `Esse id já está cadastrado: ${dup.name}`]
        : [
            "ok",
            `id ${id} encontrado${nameFromUrl(raw) ? " · nome sugerido a partir da URL" : ""}`,
          ];

  // O botão da folha diz o que falta, em vez de só ficar apagado.
  const missing = [
    !id && "o id",
    !nameOk && "o nome",
    !sportId && "o esporte",
  ].filter((p): p is string => !!p);
  const submitLabel = create.isPending
    ? "Cadastrando…"
    : ready
      ? "Cadastrar"
      : dup
        ? "Id já cadastrado"
        : `Falta ${joinPt(missing)}`;

  return {
    sports,
    raw,
    name,
    setName,
    sportId,
    setSportId,
    sportName,
    id,
    dup,
    ready,
    hint,
    submitLabel,
    pending: create.isPending,
    changeRaw,
    submit,
    reset: () => {
      setRaw("");
      setName("");
      setSportId("");
    },
  };
}

