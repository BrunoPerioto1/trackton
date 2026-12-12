# Trackton — Dashboard

Dashboard em React pra controlar apostas esportivas. Você registra colando o print do bilhete, deixa o bot do Telegram registrar sozinho, ou digita na mão quando quiser — e depois concilia saldo por casa e olha ROI e taxa de acerto de verdade.

Backend companheiro: **[trackton-api](https://github.com/BrunoPerioto1/trackton-api)**.

```mermaid
graph LR
    U["Você"] --> UI["trackton (este app)"]
    TG["Canal de tips"] --> BOT["Bot do Telegram<br/>(trackton-api)"]
    UI -->|"REST + JWT"| API["trackton-api"]
    BOT --> API
    API --> DB[("PostgreSQL")]
```

Aposta que entra pelo Telegram e aposta digitada aqui caem no mesmo lugar. O dashboard só lê e edita o que a API tem — ele não é dono de nada.

![Dashboard do Trackton](docs/screenshots/02-dashboard.png)


---

## O print que vira formulário

Essa é a parte que eu queria mostrar. O atrito de um controle de apostas é a digitação, então o modal de "Nova aposta" aceita uma imagem e se preenche.

Tem três formas de entrar, e todas caem no mesmo fluxo: `Ctrl+V` em qualquer lugar — inclusive na lista de apostas, que abre o modal já lendo —, arrastar e soltar, ou o input de arquivo, que no celular já abre galeria e câmera direto.

![Modal de nova aposta com leitura por IA](docs/screenshots/04-nova-aposta-ia.png)

No celular a faixa vira dois botões, Galeria e Câmera:

<img src="docs/screenshots/09-mobile-nova-aposta.png" alt="Nova aposta no mobile" width="320">


O que fez a diferença não foi chamar a API. Foi o resto.

**A imagem não sobe crua.** Print de celular é um PNG de 3 MB de cor quase toda chapada. Antes de subir, ele é reduzido pra 1600px no lado maior e reconvertido pra WebP, com JPEG de fallback em Safari antigo. Sai algumas centenas de KB, sem perder nada da legibilidade do texto do bilhete. Se qualquer etapa falhar — canvas bloqueado, formato estranho —, devolve o arquivo original: melhor mandar pesado do que não mandar.

**A IA propõe, você dispõe.** Nada é salvo automático, nunca. Campo preenchido pelo modelo ganha o selo IA; campo que o backend marcou como baixa confiança fica âmbar pedindo conferência. E no instante em que você digita por cima, o selo some — dali pra frente aquele valor é seu, não do modelo, e a tela para de dizer o contrário.

**O sinal humano mais recente ganha.** Pra descobrir a casa existe uma precedência estrita: a legenda que você digita (do mesmo jeito que legenda a foto no Telegram) vence o select, que vence a logo lida do print. Qualquer coisa que você afirmou explicitamente passa na frente de qualquer coisa inferida.

**Vínculo com tip pendente.** Se o bilhete bate com uma tip que já tinha chegado, o backend devolve as candidatas ranqueadas e o modal oferece vincular, com a melhor já marcada e "não vincular" sempre a um clique. O botão muda pra "Registrar e vincular", pra ação nunca ser ambígua.

E alguns detalhes que só aparecem usando: trocar o print no meio de uma leitura descarta a resposta em voo, senão uma leitura lenta sobrescreve a rápida que veio depois. "Trocar" e "Remover" limpam o formulário inteiro e não só a miniatura — deixar odd e stake do bilhete anterior na tela enquanto a nova leitura roda é exatamente como se registra a aposta errada. E os object URLs são revogados no unmount e na troca.

---

## As telas

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/03-apostas.png" alt="Lista de apostas"><br><sub><b>Apostas</b> — 2.268 registros agrupados por mês, liquidação inline e filtros.</sub></td>
    <td width="50%"><img src="docs/screenshots/06-tips.png" alt="Fila de tips"><br><sub><b>Tips</b> — fila espelhada do canal, com stake sugerida e % da banca.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/05-casas.png" alt="Casas de apostas"><br><sub><b>Casas</b> — saldo conciliado em 88 casas.</sub></td>
    <td><img src="docs/screenshots/07-dashboard-config.png" alt="Personalizar dashboard"><br><sub><b>Personalizar dashboard</b> — reordenar, ligar/desligar e trocar o ícone de cada KPI.</sub></td>
  </tr>
</table>

<img src="docs/screenshots/08-mobile-dashboard.png" alt="Dashboard no mobile" width="300">


**Dashboard.** Gráfico de lucro diário, semanal ou mensal, cards de métrica no topo, apostas recentes e presets rápidos de período (mês atual, 60 e 90 dias, tudo).

**Apostas.** Lista paginada com filtro por status, casa, período e busca livre. A liquidação é inline: Ganha, Perdida, Meio Ganha, Meio Perdida, Cashout — que pergunta o valor recebido — ou Cancelada. Tem seleção múltipla pra resolver várias de uma vez, e agrupamento por evento.

**Nova aposta.** O modal descrito acima, com entrada manual sempre disponível em paralelo.

**Casas.** Saldo por casa, reconciliado a partir de depósitos, saques e resultados. Junto vem o comparador, que ranqueia por ROI, lucro ou taxa de acerto num período, com pódio e insights gerados — concentração de lucro, casa performando abaixo da média mas carregando stake acima dela.

**Tips.** A fila espelhada do canal, em três abas: pendentes, planilhadas e caíram, com busca, filtro por casa e o horário do jogo em cada tip. Dá pra planilhar direto daqui, em lote ou uma a uma, ou marcar que caiu e desfazer. A tip some da lista no clique e volta sozinha se a gravação falhar. A fila e o número no menu se atualizam sozinhos (a cada minuto, só com a aba visível), porque tip chega do canal sem o usuário fazer nada.

**Conferência.** O placar dos jogos chega por um job no backend, e a API propõe o resultado de cada aposta pendente. Aqui você confere e confirma, uma a uma ou em lote, ou descarta a proposta. Nada é liquidado sem esse clique. O que o motor não soube resolver vai pra uma lista à parte, com o motivo. O menu mostra quantas propostas e quantas apostas atrasadas esperam, e esses números se atualizam sozinhos a cada 2 minutos.

**Perfil.** Virou uma área com sub-rotas próprias (no desktop, a tela de Configurações, com abas Perfil e Dashboard):

- *Conta* — nome, e-mail (trocar pede a senha atual) e exclusão de conta, também com senha
- *Senha* — troca de senha; desconecta os outros aparelhos e mantém este logado
- *Telegram* — vínculo por código de seis dígitos, com a tela fechando sozinha quando o bot confirma; desvincular pede confirmação, porque tira do grupo de Tips
- *Preferências* — banca, o "avisar só acima de" (filtro de percentual mínimo das tips), e o "sugerir saque após"
- *Dashboard* — customização dos KPIs

O tema claro ou escuro se escolhe na própria tela de Perfil.

**Acesso.** Quando o acesso vence, a API responde 402 e o app leva pra tela de renovação, com o PIX copia-e-cola e o botão "Já paguei". Faltando poucos dias, um aviso no topo oferece o mesmo PIX sem sair do app. Esqueceu a senha: o código chega pelo bot do Telegram.

**Admin.** Só pra papel de admin, e barrado de verdade no backend: saúde do pipeline (Telegram → tip → fan-out → coletor → liquidação), tips que não geraram mensagem, usuários (liberar, estender acesso, desativar, tirar do grupo de Tips) e o cadastro global de casas.

A customização do dashboard é mais do que parece: você reordena os cards arrastando, liga e desliga cada um, escolhe o ícone de cada KPI a partir de um registry, e define as cores de valor positivo e negativo. Tem restaurar padrão e anúncios de acessibilidade no reordenamento, porque arrastar com o teclado precisava funcionar também.

**Exportação.** Apostas, movimentações e resumo mensal, cada um em CSV com separador ponto-e-vírgula, que é o que o Excel em português espera. É a saída pra planilha e pra declaração de imposto.

**Auth.** Login, cadastro e recuperação de senha, com JWT e rota protegida.

Toda tela tem layout mobile de verdade, com bottom sheet em vez de diálogo espremido. Não é firula: registrar aposta acontece no celular, quase sempre em pé.

---

## Stack

React 18 com TypeScript, build no Vite. Tailwind com os padrões do shadcn/ui sobre primitivas Radix, ícones Phosphor e tema claro/escuro com `next-themes`. TanStack Query cuidando de estado de servidor, React Router nas rotas, Recharts nos gráficos, date-fns nas datas e Axios no HTTP. Deploy na Vercel.

Os tokens de design são CSS variables em `src/index.css`, registradas no `tailwind.config.ts`. Isso é o que permite escrever `text-accent-text` ou `bg-positive` em vez de espalhar hex pelo código — a cor é nomeada pelo papel que exerce, e trocar o tema é mexer num arquivo.

---

## Organização

```
src/
├── api/
│   ├── apiClient.ts    instâncias axios por recurso + interceptor de JWT
│   └── routes/         um arquivo por endpoint
├── components/
│   ├── admin/          painel: pipeline, usuários, casas
│   ├── apostas/        lista, filtros, formulário, upload do bilhete
│   ├── auth/           login, cadastro, recuperação de senha
│   ├── conferir/       detalhe da proposta de liquidação
│   ├── dashboard/      gráficos, cards de KPI, registry de ícones
│   ├── house/          saldos e comparador
│   ├── tips/           fila de tips
│   ├── perfil/         cards de conta, preferências, exportação
│   ├── layout/         shell, navegação, aviso de vencimento
│   └── ui/             primitivas shadcn
├── hooks/
│   ├── apostas/        estado do formulário, leitura do bilhete, conferência
│   ├── dashboard/      preferências de KPI
│   └── queries/        wrappers de TanStack Query
├── lib/                formatação, sessão, compressão de imagem, exportação CSV
└── pages/              telas de rota (perfil/ com as sub-rotas)

```

Vale notar uma decisão: os formulários de aposta do desktop e do mobile são duas apresentações sobre **um** hook, o `use-aposta-form`. Mesma validação, mesmo payload, mesmo comportamento da IA. Só o layout muda. Foi isso que evitou que a leitura do bilhete precisasse ser implementada duas vezes.

---

## Rodando

```bash
npm install
cp .env.example .env.local   # aponte VITE_API_URL pro seu backend
npm run dev                  # http://localhost:8080
```

Só existe uma variável: `VITE_API_URL`, a URL base da API (trackton-api), com barra no final.

```bash
npm run build
npm run typecheck
npm run lint
```

---

## Status

Projeto pessoal, em desenvolvimento ativo. Está aqui como portfólio.

Não publico link de demonstração: a instância que uso guarda movimentação financeira real, e sem login
aberto um link só levaria a uma tela de entrada. Os prints acima são da aplicação rodando de verdade — e
quem quiser mexer sobe o projeto localmente com os passos acima, apontando `VITE_API_URL` para a própria
instância do backend.
