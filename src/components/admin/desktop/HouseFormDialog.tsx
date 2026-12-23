import { useState } from "react";
import { Check } from "@phosphor-icons/react";
import { DeskModal, DeskModalBody, DeskModalFooter } from "@/components/desktop/modal";
import { DK_PRIMARY, DK_SECONDARY } from "@/components/desktop/styles";
import { Segmented } from "@/components/ui/segmented";
import { HouseAccessFields, houseAccessOf, type HouseAccess } from "@/components/admin/HouseAccessFields";
import { FIELD } from "@/components/perfil/desktop/parts";
import { useCreateAdminHouse, useUpdateAdminHouse } from "@/hooks/queries/use-admin";
import { splitAliases } from "@/hooks/admin/use-admin-houses-view";
import { REGULATION_OPTIONS, SITE_HINT, type AdminHouse, type HouseRegulation } from "@/api/routes/get-admin";
import { actionToast } from "@/lib/action-toast";
import { getErrorMessage } from "@/lib/api-error";

/** Nova casa e edição no mesmo formulário. Cadastro global: vale para todos. */
export function HouseFormDialog({ house, onClose }: { house: AdminHouse | null; onClose: () => void }) {
  const create = useCreateAdminHouse();
  const update = useUpdateAdminHouse();
  const [name, setName] = useState(house?.name ?? "");
  const [aliases, setAliases] = useState(house?.aliases.join(", ") ?? "");
  const [site, setSite] = useState(house?.websiteUrl ?? "");
  // Nova casa nasce offshore: depois da MP as federais estão fora do ar.
  const [regulation, setRegulation] = useState<HouseRegulation>(house?.regulation ?? "offshore");
  const [access, setAccess] = useState<HouseAccess>(houseAccessOf(house));
  const pending = create.isPending || update.isPending;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || pending) return;
    const params = { name: name.trim(), aliases: splitAliases(aliases), websiteUrl: site.trim() || null, regulation, ...access };
    const fail = (fallback: string) => (err: unknown) => actionToast.error({ description: getErrorMessage(err, fallback) });
    if (house) {
      update.mutate(
        { id: house.id, ...params },
        { onSuccess: () => { actionToast.success({ title: "Casa salva" }); onClose(); }, onError: fail("Não foi possível salvar a casa.") },
      );
    } else {
      create.mutate(params, {
        onSuccess: (created) => { actionToast.success({ title: `${created.name} cadastrada` }); onClose(); },
        // O 400 é informativo (nome repetido, apelido de outra casa): vai a mensagem do servidor.
        onError: fail("Não foi possível cadastrar a casa."),
      });
    }
  };

  return (
    <DeskModal open onClose={() => !pending && onClose()} title={house ? "Editar casa" : "Nova casa"} subtitle="Cadastro global: vale para todos os usuários">
      <form onSubmit={submit}>
        <DeskModalBody>
          <label className="flex flex-col gap-1.5 text-[12px] text-ink2">
            Nome
            <input autoFocus className={FIELD} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1.5 text-[12px] text-ink2">
            Apelidos, separados por vírgula
            <input className={FIELD} value={aliases} onChange={(e) => setAliases(e.target.value)} placeholder="Superbet Brasil" />
            <span className="text-ink3">A grafia que aparece na tip.</span>
          </label>
          <div className="flex flex-col gap-1.5 text-[12px] text-ink2">
            Regulação
            <Segmented label="Regulação" value={regulation} options={REGULATION_OPTIONS} onChange={setRegulation} />
          </div>
          <label className="flex flex-col gap-1.5 text-[12px] text-ink2">
            Site (opcional)
            <input className={FIELD} inputMode="url" value={site} onChange={(e) => setSite(e.target.value)} placeholder={SITE_HINT[regulation].placeholder} />
            <span className="text-ink3">{SITE_HINT[regulation].help}</span>
          </label>
          <HouseAccessFields value={access} onChange={setAccess} />
        </DeskModalBody>
        <DeskModalFooter>
          <button type="button" onClick={onClose} disabled={pending} className={DK_SECONDARY}>Cancelar</button>
          <button type="submit" disabled={!name.trim() || pending} className={DK_PRIMARY}>
            <Check size={14} weight="bold" /> {pending ? "Salvando…" : house ? "Salvar" : "Cadastrar"}
          </button>
        </DeskModalFooter>
      </form>
    </DeskModal>
  );
}
