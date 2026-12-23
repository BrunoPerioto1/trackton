# Desktop novo: o que falta

Situação em 23/12/2026, branch `feat/desktop-v2`. Sem push e sem merge.
Desenho: `C:/dev-bot-1.4/design-desktop/` (comece pelo `LEIA-ME.md`) e `F:/trackton.pen`.

## Pronto

- As 8 etapas: Dashboard, Apostas, Tips, Conferência, Casas, Valor, Configurações e Administração.
- Skeleton de carregamento novo e estados de vazio e erro nas telas.
- Typecheck, lint (0 erros, 18 avisos) e build passando.

## Por onde continuar

1. Entrar na conta em `localhost:8080` (a prévia estava no login, então nada foi visto com dados reais).
2. Comparar cada tela com o desenho, em 1440px e 1024px, no escuro e no claro. Só olhar, sem gravar nada.
3. Corrigir o que aparecer e resolver as diferenças abaixo.
4. Subir só com o "pode subir" do Bruno.

## Diferente do desenho

| Onde | O que ficou | O que fazer |
|---|---|---|
| Dashboard | 4 KPIs em vez de 5: é o limite das preferências (`MAX_VISIBLE_KPIS`) | Bruno decide se aumenta |
| Dashboard | A janela do dia perdeu os filtros por resultado, sem ninguém pedir | Devolver |
| Dashboard | KPI sem ícone, mas a escolha de ícone continua em Configurações | Decidir se tira a escolha |
| Apostas | O menu ⋯ de cada aposta virou ações no painel | Conferir se nada se perdeu |
| Casas | Os grupos viraram abas | Conferir |
| Configurações | "Banca e casas" virou página própria | Conferir |
| Pipeline | Cada alerta mostra a etapa, não a hora da última ocorrência | Conferir |

Mantido de hoje, mesmo sem estar no desenho: aba Banca, botão de acesso no topo, menu recolhível; "Marcar como caiu" e "Mais recentes" em Tips; "Anuladas" e "selecionar tudo" na Conferência; "Números" e "Contas" em Casas; "Outra data", "Desvincular", "Desbloquear" e "Convidar" em Usuários.

## Falta na API

- **Detalhe da aposta:** placar, escanteios e "Entrou por".
- **Conferência:** nome da casa na proposta. "O jogo teve" mostra a explicação que o motor já dá.

## Não testado

- Qualquer tela com os dados reais.
- **Janelas:** editar aposta, cashout, leitura de print, contas da casa, exclusão, troca de senha, nova competição e filtros de usuários.
- **Skeleton:** não foi visto aparecendo em Valor, nas abas de Configurações nem na Administração (menos o Scanner).
- **Vazio e erro:** Casas, Conferência e Valor. Na Administração, o erro só foi visto no Pipeline.
- **Tema claro em 1440px:** várias telas só foram vistas em 1024px.
- **Celular em 375px:** faltaram o detalhe de usuário e, em Configurações, o perfil e o plano. `src/index.css` e `tailwind.config.ts` mudaram e valem para o celular também.

## Pendências fora do desktop

- **Valor (já no ar, `trackton-api` `19308be`):** mandar de novo um print de "Para se qualificar" e ver se o mercado vem como "se classifica".
- **Valor, próximas ideias:** estimar "Ambas marcam" quando a Pinnacle não abre e guardar as consultas sem resposta.
- **Apostas de teste de R$ 1 abertas na conta:** TESTE x TESTE (Cloudbet) e San Martin Corrientes x La Union Formosa (Stake.com). Excluir quando o Bruno pedir.
