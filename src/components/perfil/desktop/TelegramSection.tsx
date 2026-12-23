import { useEffect, useState, type ReactNode } from "react";
import { ArrowSquareOut, Copy, LinkBreak, LinkSimple } from "@phosphor-icons/react";
import { DK_PRIMARY, DK_SECONDARY } from "@/components/desktop/styles";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { actionToast } from "@/lib/action-toast";
import { getErrorMessage } from "@/lib/api-error";
import { UNLINK_TELEGRAM_WARNING } from "@/lib/telegram-unlink";
import { BOT_URL } from "@/lib/telegram-bot";
import { cn } from "@/lib/utils";
import { postTelegramLinkCode } from "@/api/routes/post-telegram-link";
import { postUnlinkTelegram } from "@/api/routes/post-unlink-telegram";
import { useMe } from "@/hooks/queries/use-me";
import type { MeResponse } from "@/api/routes/get-me";
import { Card } from "./parts";

type Tone = "neutral" | "success" | "warning";

const TONE: Record<Tone, string> = { neutral: "text-ink3", success: "text-success", warning: "text-warning" };

// Card do desktop: não vinculado → código gerado → vinculado.
// A tela /profile/telegram (celular) tem o fluxo com contagem e dígitos.
export function TelegramSection({ me }: { me: MeResponse }) {
  const { reloadMe } = useMe();
  const [linking, setLinking] = useState(false);
  const [code, setCode] = useState<{ value: string; expiresAt: number } | null>(null);
  const [expired, setExpired] = useState(false);
  const [confirmUnlink, setConfirmUnlink] = useState(false);
  const [unlinking, setUnlinking] = useState(false);
  const isLinked = !!me.telegramUserId;
  const command = code ? `/vincular ${code.value}` : "";

  // Quem confirma a vinculação é o bot, do lado de lá: enquanto o código vale,
  // a tela pergunta ao /me a cada 5s. Venceu, para de perguntar.
  useEffect(() => {
    if (!code || isLinked) return;
    const poll = setInterval(() => reloadMe(), 5000);
    const expire = setTimeout(() => setExpired(true), Math.max(0, code.expiresAt - Date.now()));
    return () => {
      clearInterval(poll);
      clearTimeout(expire);
    };
  }, [code, isLinked, reloadMe]);

  useEffect(() => {
    if (isLinked && code) {
      setCode(null);
      actionToast.success({ title: "Telegram vinculado" });
    }
  }, [isLinked, code]);

  const copyCommand = async (line: string) => {
    try {
      await navigator.clipboard.writeText(line);
      return true;
    } catch {
      return false; // clipboard é best-effort: o comando está na tela pra digitar
    }
  };

  const handleGenerate = async () => {
    try {
      setLinking(true);
      const res = await postTelegramLinkCode();
      setCode({ value: res.code, expiresAt: new Date(res.expiresAt).getTime() });
      setExpired(false);
      const copied = await copyCommand(`/vincular ${res.code}`);
      actionToast.success({
        title: "Código gerado",
        description: copied ? "O comando já está copiado: é só colar no bot." : `Envie /vincular ${res.code} no bot.`,
      });
    } catch (error) {
      actionToast.error({ description: getErrorMessage(error, "Falha ao gerar código.") });
    } finally {
      setLinking(false);
    }
  };

  const handleUnlink = async () => {
    setUnlinking(true);
    try {
      await postUnlinkTelegram();
      actionToast.success({ title: "Telegram desvinculado" });
      setConfirmUnlink(false);
      reloadMe();
    } catch (error) {
      actionToast.error({ description: getErrorMessage(error, "Falha ao desvincular.") });
    } finally {
      setUnlinking(false);
    }
  };

  const waiting = !isLinked && !!code && !expired;

  let status: { tone: Tone; label: string };
  let detail: ReactNode;
  let action: ReactNode;

  if (isLinked) {
    status = { tone: "success", label: "Vinculado" };
    // Nem toda conta do Telegram tem @; sem ele, o texto genérico.
    const handle = me.telegramUsername ? `@${me.telegramUsername}` : "Conta vinculada";
    const since = me.telegramLinkedAt ? ` · desde ${new Date(me.telegramLinkedAt).toLocaleDateString("pt-BR")}` : "";
    detail = `${handle}${since}`;
    action = (
      <button type="button" className={DK_SECONDARY} onClick={() => setConfirmUnlink(true)}>
        <LinkBreak size={14} /> Desvincular
      </button>
    );
  } else if (waiting) {
    status = { tone: "warning", label: "Aguardando código" };
    detail = (
      <span className="flex items-center gap-1.5">
        Envie
        <button
          type="button"
          onClick={async () => {
            if (await copyCommand(command)) actionToast.success({ title: "Comando copiado" });
          }}
          className="inline-flex items-center gap-1.5 rounded-md border border-foreground/10 bg-foreground/[0.04] px-2 py-0.5 font-mono text-[13px] text-foreground hover:bg-foreground/[0.08] transition-colors"
          aria-label={`Copiar ${command}`}
        >
          {command}
          <Copy size={13} className="text-zinc-400" />
        </button>
        no bot
      </span>
    );
    action = (
      <a href={BOT_URL} target="_blank" rel="noreferrer" className={DK_PRIMARY}>
        <ArrowSquareOut size={14} /> Abrir bot
      </a>
    );
  } else {
    status = { tone: "neutral", label: code ? "Código expirado" : "Não vinculado" };
    detail = code ? "O código venceu. Gere outro pra vincular." : "Nenhuma conta conectada";
    action = (
      <button type="button" className={DK_PRIMARY} onClick={handleGenerate} disabled={linking}>
        <LinkSimple size={14} /> {linking ? "Gerando…" : code ? "Gerar outro código" : "Vincular Telegram"}
      </button>
    );
  }

  return (
    <Card id="integrations-title" title="Telegram" description="Registre apostas por mensagem e veja o que falta com /pendentes.">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-medium">{isLinked ? "Conta vinculada" : "Sua conta"}</p>
          <div className="mt-0.5 truncate text-[12px] text-ink3">{detail}</div>
        </div>
        <span className={cn("flex shrink-0 items-center gap-1.5 text-[13px]", TONE[status.tone])}>
          <span className="size-1.5 rounded-full bg-current" /> {status.label}
        </span>
        {action}
      </div>

      <ConfirmDialog
        open={confirmUnlink}
        onOpenChange={setConfirmUnlink}
        title="Desvincular o Telegram?"
        description={UNLINK_TELEGRAM_WARNING}
        confirmLabel={unlinking ? "Desvinculando…" : "Desvincular"}
        destructive
        pending={unlinking}
        onConfirm={() => void handleUnlink()}
      />
    </Card>
  );
}
