import { useEffect, useState } from "react";
import { DownloadSimple, Key, Sparkle, Trash } from "@phosphor-icons/react";
import { DK_SECONDARY } from "@/components/desktop/styles";
import { actionToast } from "@/lib/action-toast";
import { getErrorMessage } from "@/lib/api-error";
import { exportAllBetsCsv, exportMonthlyCsv, exportTransactionsCsv } from "@/lib/bet-exports";
import { formatInt } from "@/lib/format";
import { cn } from "@/lib/utils";
import { patchMe, type UpdateMeParams } from "@/api/routes/patch-me";
import type { MeResponse } from "@/api/routes/get-me";
import { useMe } from "@/hooks/queries/use-me";
import { usePlan, useProGate } from "@/hooks/queries/use-plan";
import { DeleteAccountDialog } from "../DeleteAccountDialog";
import { ChangePasswordModal } from "./ChangePasswordModal";
import { TelegramSection } from "./TelegramSection";
import { Card, FIELD, Row, SaveBar } from "./parts";

function ExportRows({ totalBets }: { totalBets: number }) {
  const [running, setRunning] = useState<string | null>(null);
  const proGate = useProGate();
  // Sem o catch a falha virava promise solta: o botão não fazia nada.
  const download = async (label: string, run: () => Promise<void>) => {
    if (!proGate("csvExport", "Exportar CSV")) return;
    setRunning(label);
    try {
      await run();
    } catch (err) {
      actionToast.error({ description: getErrorMessage(err, `Não foi possível baixar ${label.toLowerCase()}.`) });
    } finally {
      setRunning(null);
    }
  };
  const rows = [
    { label: "Apostas", sub: `${formatInt(totalBets)} linhas, todas as casas`, run: exportAllBetsCsv },
    { label: "Movimentações", sub: "Depósitos, saques e ajustes", run: exportTransactionsCsv },
    { label: "Resumo mensal", sub: "Lucro e ROI por mês", run: exportMonthlyCsv },
  ];
  return (
    <>
      {rows.map((row) => (
        <Row key={row.label} title={row.label} sub={row.sub}>
          <button type="button" disabled={running !== null} onClick={() => void download(row.label, row.run)} aria-label={`Baixar ${row.label} em CSV`} className={DK_SECONDARY}>
            <DownloadSimple size={14} /> {running === row.label ? "Baixando…" : "Baixar CSV"}
          </button>
        </Row>
      ))}
    </>
  );
}

export function AccountTab({ me, totalBets }: { me: MeResponse; totalBets: number }) {
  const { setMe } = useMe();
  const { can } = usePlan();
  // "Nome" é o fullName: o username é gerado pelo servidor no cadastro.
  const initial = () => ({ name: me.fullName ?? "", email: me.email, currentPassword: "" });
  const [account, setAccount] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    setAccount(initial());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me]);

  const emailChanged = account.email !== me.email;
  const dirty = account.name !== (me.fullName ?? "") || emailChanged;
  // E-mail é o login: o servidor só troca com a senha atual.
  const canSave = !saving && account.name.trim() !== "" && (!emailChanged || account.currentPassword !== "");

  const save = async () => {
    if (!canSave) return;
    const payload: UpdateMeParams = { fullName: account.name.trim(), email: account.email };
    if (emailChanged) payload.currentPassword = account.currentPassword;
    setSaving(true);
    try {
      setMe(await patchMe(payload));
      actionToast.success({ title: "Alterações salvas" });
    } catch (error) {
      actionToast.error({ description: getErrorMessage(error, "Falha ao salvar.") });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Card id="profile-title" title="Perfil">
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5 text-[12px] text-ink2">
            Nome
            <input className={FIELD} value={account.name} onChange={(e) => setAccount((p) => ({ ...p, name: e.target.value }))} />
          </label>
          <label className="flex flex-col gap-1.5 text-[12px] text-ink2">
            E-mail
            <input type="email" className={FIELD} value={account.email} onChange={(e) => setAccount((p) => ({ ...p, email: e.target.value }))} />
          </label>
          {emailChanged && (
            <label className="col-span-2 flex flex-col gap-1.5 text-[12px] text-ink2">
              Senha atual (para trocar o e-mail)
              <input type="password" autoComplete="current-password" className={FIELD} value={account.currentPassword} onChange={(e) => setAccount((p) => ({ ...p, currentPassword: e.target.value }))} />
            </label>
          )}
        </div>
        <Row title="Senha" sub="Troque a senha usada para entrar" className="mt-4 !border-t pb-0 pt-3">
          <button type="button" onClick={() => setPasswordOpen(true)} className={DK_SECONDARY}>
            <Key size={14} /> Alterar senha
          </button>
        </Row>
      </Card>

      <TelegramSection me={me} />

      <Card
        id="export-title"
        title="Baixar seus dados"
        // No Grátis o Baixar CSV abre o aviso do Pro; o selo avisa antes do clique.
        badge={!can("csvExport") && (
          <span className="inline-flex items-center gap-1 rounded-md bg-soft px-1.5 py-0.5 text-[11px] font-medium text-accent-text">
            <Sparkle size={11} weight="fill" /> Pro
          </span>
        )}
        description="Arquivos CSV que abrem direto no Excel."
      >
        <ExportRows totalBets={totalBets} />
      </Card>

      <Card id="delete-title" title="Excluir conta">
        <div className="flex items-center justify-between gap-4">
          <p className="text-[13px] text-ink2">Apaga apostas, casas e histórico. Não dá para desfazer.</p>
          <button type="button" onClick={() => setDeleteOpen(true)} className={cn(DK_SECONDARY, "bg-danger/10 text-danger")}>
            <Trash size={14} /> Excluir conta
          </button>
        </div>
      </Card>

      {dirty && <SaveBar saving={saving} canSave={canSave} onSave={() => void save()} onDiscard={() => setAccount(initial())} />}
      <p className="text-right text-[12px] tabular-nums text-ink3">
        {me.createdAt && `Membro desde ${new Date(me.createdAt).toLocaleDateString("pt-BR", { month: "short", year: "numeric" })} · `}Trackton v{__APP_VERSION__}
      </p>

      {passwordOpen && <ChangePasswordModal onClose={() => setPasswordOpen(false)} />}
      <DeleteAccountDialog open={deleteOpen} onOpenChange={setDeleteOpen} />
    </>
  );
}
