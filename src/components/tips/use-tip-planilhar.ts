import { useState } from "react";
import { parsePtBrNumber } from "@/lib/format";
import { defaultHouseOption, tipHouseOptions } from "@/lib/tip-houses";
import type { PlanilharTipDto, TipItem } from "@/api/routes/get-tips";

export const toInput = (value: number | null) => value?.toFixed(2).replace(".", ",") ?? "";

// Estado e contas do "Conseguiu apostar?", compartilhados pelo sheet (mobile)
// e pelo dialog (desktop) — as duas telas fazem a mesma pergunta, só o
// invólucro muda.
// `initial` vem do "Odd mudou?": a stake e a odd de agora substituem as da tip,
// e o bloco da odd já abre — a odd diferente é o motivo de estar ali.
export function useTipPlanilhar(tip: TipItem, initial?: { stake: number | null; odd: number }) {
  // Onde a pessoa apostou: a casa da tip ou uma alternativa ("Abrir na Stake").
  // Cada uma tem odd e stake próprias; escolher preenche as duas.
  const houseOptions = tipHouseOptions(tip);
  const [houseOption, setHouseOption] = useState(initial ? 0 : defaultHouseOption(tip));
  const start = houseOptions[houseOption];
  const [stake, setStake] = useState(toInput(initial?.stake ?? start.recommendedStake));
  const [odd, setOdd] = useState(toInput(initial?.odd ?? start.odd));
  const [houseIds, setHouseIds] = useState<number[]>(
    !start.main && start.houseId ? [start.houseId] : [],
  );
  const [editing, setEditing] = useState(initial !== undefined);

  const pickHouse = (index: number) => {
    const option = houseOptions[index];
    if (!option) return;
    setHouseOption(index);
    setStake(toInput(option.recommendedStake));
    setOdd(toInput(option.odd));
    // Na principal o servidor já sabe a casa (e lê a editada no bot).
    setHouseIds(!option.main && option.houseId ? [option.houseId] : []);
  };

  const stakeValue = parsePtBrNumber(stake);
  const oddValue = parsePtBrNumber(odd);
  const valid = stakeValue > 0 && oddValue > 1;

  const overrides = (): PlanilharTipDto => ({
    stake: stakeValue,
    odd: oddValue,
    ...(houseIds[0] ? { houseId: houseIds[0] } : {}),
  });

  return {
    houseOptions,
    houseOption,
    pickHouse,
    stake,
    setStake,
    odd,
    setOdd,
    houseIds,
    setHouseIds,
    editing,
    setEditing,
    stakeValue,
    oddValue,
    valid,
    retorno: stakeValue * oddValue,
    overrides,
  };
}

export type TipPlanilharForm = ReturnType<typeof useTipPlanilhar>;
