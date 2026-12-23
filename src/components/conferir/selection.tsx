import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Seleção das duas abas. No celular liga com "Selecionar"; no desktop é a
 * própria bolinha (com shift+clique). O que sai da lista (confirmado, recusado,
 * refetch) sai da seleção junto.
 */
export function useSelecao(ids: readonly number[]) {
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const anchor = useRef<number | null>(null);
  const chave = ids.join(",");

  useEffect(() => {
    const vivos = new Set(ids);
    setSelected((prev) => {
      const next = new Set([...prev].filter((id) => vivos.has(id)));
      return next.size === prev.size ? prev : next;
    });
    if (!ids.length) setSelecting(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `chave` resume `ids`
  }, [chave]);

  const sair = useCallback(() => {
    anchor.current = null;
    setSelecting(false);
    setSelected(new Set());
  }, []);
  const toggle = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  /** Desktop: marca ou desmarca; com shift, o intervalo desde a última. */
  const marcar = (id: number, shift = false) => {
    const from = anchor.current == null ? -1 : ids.indexOf(anchor.current);
    const to = ids.indexOf(id);
    const range = shift && from >= 0 ? ids.slice(Math.min(from, to), Math.max(from, to) + 1) : [id];
    if (!shift || from < 0) anchor.current = id;
    setSelected((prev) => {
      const next = new Set(prev);
      const remove = prev.has(id);
      for (const item of range) {
        if (remove) next.delete(item);
        else next.add(item);
      }
      return next;
    });
  };
  const todas = ids.length > 0 && selected.size === ids.length;
  const toggleTodas = () => setSelected(todas ? new Set() : new Set(ids));

  return {
    selecting,
    ligar: () => setSelecting(true),
    sair,
    selected,
    ids: [...selected],
    toggle,
    marcar,
    /** Linha aberta: vira o começo do próximo shift+clique. */
    ancorar: (id: number) => {
      anchor.current = id;
    },
    todas,
    toggleTodas,
  };
}
