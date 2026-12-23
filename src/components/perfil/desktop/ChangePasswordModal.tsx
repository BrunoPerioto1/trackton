import { useState, type FormEvent } from "react";
import { DeskModal, DeskModalBody, DeskModalFooter } from "@/components/desktop/modal";
import { DK_PRIMARY, DK_SECONDARY } from "@/components/desktop/styles";
import { actionToast } from "@/lib/action-toast";
import { getErrorMessage } from "@/lib/api-error";
import { replaceToken } from "@/lib/auth-session";
import { cn } from "@/lib/utils";
import { postChangePassword } from "@/api/routes/post-change-password";
import { MIN_PASSWORD } from "@/hooks/auth/use-register-form";
import { FIELD } from "./parts";

const EMPTY = { current: "", next: "", confirm: "" };

function PasswordField({ label, autoComplete, value, onChange, error, autoFocus }: {
  label: string; autoComplete: string; value: string; onChange: (value: string) => void; error?: string | null; autoFocus?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-[12px] text-ink2">
      {label}
      <input type="password" autoFocus={autoFocus} autoComplete={autoComplete} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} className={cn(FIELD, error && "border-danger")} />
      {error && <span className="text-danger">{error}</span>}
    </label>
  );
}

/** Troca de senha no desktop, com a confirmação que a tela do celular não tem. */
export function ChangePasswordModal({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState(EMPTY);
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const tooShort = form.next.length > 0 && form.next.length < MIN_PASSWORD;
  const mismatch = form.confirm.length > 0 && form.confirm !== form.next;
  const canSave = !saving && form.current.length > 0 && form.next.length >= MIN_PASSWORD && form.confirm === form.next;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    setSaving(true);
    setServerError(null);
    try {
      const { access_token } = await postChangePassword({ currentPassword: form.current, newPassword: form.next });
      // A senha nova derrubou todas as sessões; esta segue com o token novo.
      replaceToken(access_token);
      actionToast.success({ title: "Senha alterada", description: "Os outros aparelhos foram desconectados." });
      onClose();
    } catch (err) {
      setServerError(getErrorMessage(err, "Falha ao alterar a senha."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DeskModal open onClose={() => !saving && onClose()} title="Alterar senha" subtitle="Você continua conectado neste aparelho">
      <form onSubmit={handleSubmit}>
        <DeskModalBody>
          <PasswordField label="Senha atual" autoFocus autoComplete="current-password" value={form.current} error={serverError} onChange={(current) => { setServerError(null); setForm((p) => ({ ...p, current })); }} />
          <PasswordField label="Nova senha" autoComplete="new-password" value={form.next} error={tooShort ? `Use ${MIN_PASSWORD} caracteres ou mais.` : null} onChange={(next) => setForm((p) => ({ ...p, next }))} />
          <PasswordField label="Confirmar nova senha" autoComplete="new-password" value={form.confirm} error={mismatch ? "As senhas não são iguais." : null} onChange={(confirm) => setForm((p) => ({ ...p, confirm }))} />
        </DeskModalBody>
        <DeskModalFooter>
          <button type="button" onClick={onClose} disabled={saving} className={DK_SECONDARY}>Cancelar</button>
          <button type="submit" disabled={!canSave} className={DK_PRIMARY}>{saving ? "Alterando…" : "Alterar senha"}</button>
        </DeskModalFooter>
      </form>
    </DeskModal>
  );
}
