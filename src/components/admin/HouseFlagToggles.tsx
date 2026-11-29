import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

export type HouseFlags = { requiresVpn: boolean; acceptsCrypto: boolean };

const FLAGS = [
  { key: "requiresVpn", label: "Precisa de VPN", help: "Site bloqueado no Brasil" },
  { key: "acceptsCrypto", label: "Aceita cripto", help: "Depósito e saque em criptomoeda" },
] as const;

/**
 * As duas marcas da casa no cadastro (desktop e celular). "Precisa de VPN"
 * liga o verificador da tela de Casas: quem abre o site com a conexão saindo
 * pelo Brasil recebe o aviso antes.
 */
export function HouseFlagToggles({
  value,
  onChange,
  className,
  stacked,
}: {
  value: HouseFlags;
  onChange: (next: HouseFlags) => void;
  className?: string;
  /** Celular: uma marca por linha, com a explicação embaixo. */
  stacked?: boolean;
}) {
  return (
    <div className={cn("flex gap-x-4 gap-y-2", stacked ? "flex-col" : "flex-wrap items-center", className)}>
      {FLAGS.map((f) => (
        <label key={f.key} className="flex items-center gap-2 text-sm cursor-pointer select-none" title={f.help}>
          <Checkbox checked={value[f.key]} onCheckedChange={(c) => onChange({ ...value, [f.key]: c === true })} />
          <span>
            {f.label}
            {stacked && <span className="block text-xs text-muted">{f.help}</span>}
          </span>
        </label>
      ))}
    </div>
  );
}
