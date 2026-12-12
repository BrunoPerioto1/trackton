# Mobile enxuto: dúvidas em aberto

Refação das telas do celular seguindo o frame "Trackton · Proposta mobile por seção" do `trackton.pen` (Início, Tips, Apostas, Conferência e Casas). Abaixo, onde a implementação teve que decidir algo que o design não resolve sozinho.

## 1. Dados que o design mostra e a API não manda

Para cada um, a tela mostra outra coisa ou tira o dado. Falta decidir se vale acrescentar o campo na API.

| Onde | O design mostra | O que ficou |
| --- | --- | --- |
| Início · resumo | Odd média com "mín. 1.40 · máx. 4.50" | "N em aberto" |
| Tips · planilhadas | "772 planilhadas · R$ 38.210 apostados" | Só a contagem |
| Tips · caíram | "1.735 caíram · 74 só neste mês" | Só a contagem |
| Tips · caíram | "Caiu às 20:14" | Só "Caiu" |
| Tips · planilhadas | "Planilhada · R$ 26,80" (o valor apostado) | A stake sugerida da tip |
| Conferência · vazia | "Hoje: 7 confirmadas · +R$ 56,40" | Tirado |
| Apostas · folha de Status | Quantas apostas tem cada status | Sem contagem |
| Conferência · lista | O que o bot apurou ("3 cartões") | O placar; o apurado só aparece na proposta aberta |

## 2. Gráfico "Dia a dia" em períodos longos

Uma barra por dia não cabe em 3 meses, Ano ou Tudo. A tela agrupa por semana (até ~4 meses) ou por mês, e o título vira "Semana a semana" ou "Mês a mês". Nesses casos, tocar na barra só mostra o valor; a folha com as apostas abre só quando a barra é um dia. Está bom assim?

## 3. Busca de jogo na Nova aposta

O design põe uma lupa no campo Jogo porque "busca nos jogos já cadastrados". Essa busca não existe, então o campo ficou de texto comum, sem lupa.

## 4. Data da movimentação ("Trocar")

A API não aceita data ao criar a movimentação. A folha mostra só "Hoje, HH:mm", sem o "Trocar".

## 5. Ajuste de saldo real

O design deixa só Depósito e Saque. O ajuste pro saldo real (fecha casa no vermelho por depósito nunca lançado) ficou num link discreto embaixo, pra não perder a função. Pode sair de vez?

## 6. Cashout em lote

O "Mais" da seleção de Apostas no design inclui Cashout. Ficou de fora: cada aposta precisa do valor que voltou, e isso é no detalhe, uma por uma.

## 7. Mudar o resultado de uma aposta liquidada

O design tira o botão "Alterar liquidação". Para não perder o caminho, tocar na caixa do resultado abre a folha de Liquidar (que também tem "Voltar a pendente").

## 8. Casas paradas

- "As 3 mais relevantes" ficou como as 3 apostadas há menos tempo.
- As casas "Sem uso" (nunca apostou, sem saldo) entraram junto com as Paradas, já que o design só tem dois grupos.

## 9. Ordem padrão das tips

A fila deixou de ser separada em A iniciar / Sem horário / Iniciados; a ordem padrão é "Mais recentes", como no design. "Começa antes" e "Maior %" estão na folha de filtros. O desktop continua agrupado.

## 10. Múltiplas nas tips

O card de múltipla aparece quando o jogo vem com " / " separando os confrontos (o mercado é separado do mesmo jeito). Confirmar se o canal sempre manda nesse formato.

## 11. Filtro ativo

Com filtro ativo, o ícone de ajuste ganha um ponto azul (como no design) em vez do número de filtros.

## 12. Saldo depois de cada movimentação

O "saldo R$ X" de cada movimentação no detalhe da casa é a soma corrida das movimentações, sem o lucro das apostas (mesma conta do histórico antigo). Pode não bater com o saldo da casa naquela hora.
