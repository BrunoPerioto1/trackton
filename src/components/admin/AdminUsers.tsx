import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { AdminUsersMobile } from "@/components/admin/AdminUsersMobile";
import { UsersDesktop } from "@/components/admin/desktop/UsersDesktop";
import { useAdminUsersView, type AdminUsersView } from "@/hooks/admin/use-admin-users-view";
import { useIsMobile } from "@/hooks/use-mobile";
import { displayName } from "@/lib/admin-users";

function PromoteDialog({ view }: { view: AdminUsersView }) {
  const user = view.promoting;
  return (
    <ConfirmDialog
      open={!!user}
      onOpenChange={(open) => !open && view.cancelPromote()}
      title={`Tornar ${user ? displayName(user) : ""} administrador?`}
      description="Admin vê e altera todos os usuários, casas e o pipeline de tips. Dá pra desfazer depois, mudando o papel de volta."
      confirmLabel="Tornar admin"
      onConfirm={view.confirmPromote}
    />
  );
}

/** Admin · Usuários: cada tamanho de tela tem a sua lista e o seu detalhe. */
export function AdminUsers() {
  const view = useAdminUsersView();
  const isMobile = useIsMobile();

  return (
    <>
      {isMobile ? <AdminUsersMobile view={view} /> : <UsersDesktop view={view} />}
      <PromoteDialog view={view} />
    </>
  );
}
