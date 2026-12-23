import { DeskModal } from "@/components/desktop/modal";
import { ApostaForm } from "./ApostaForm";
import { MobileApostaFormSheet } from "./MobileApostaFormSheet";
import { type BetItem } from "@/api/routes/get-bets";
import { useIsMobile } from "@/hooks/use-mobile";

interface ApostaFormModalProps {
  onApostaAdded: (aposta: BetItem) => void;
  open: boolean;
  onClose: () => void;
  /** Prints colados na lista de Apostas, antes do modal existir. */
  pendingImage?: File | File[] | null;
  onPendingImageConsumed?: () => void;
}

export function ApostaFormModal({ onApostaAdded, open, onClose, pendingImage, onPendingImageConsumed }: ApostaFormModalProps) {
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <MobileApostaFormSheet
        open={open}
        onClose={onClose}
        onApostaAdded={onApostaAdded}
        pendingImage={pendingImage}
        onPendingImageConsumed={onPendingImageConsumed}
      />
    );
  }

  const handleApostaAdded = (aposta: BetItem) => {
    onApostaAdded(aposta);
    onClose();
  };

  return (
    <DeskModal open={open} onClose={onClose} title="Nova aposta">
      <ApostaForm
        onApostaAdded={handleApostaAdded}
        pendingImage={pendingImage}
        onPendingImageConsumed={onPendingImageConsumed}
        onCancel={onClose}
      />
    </DeskModal>
  );
}
