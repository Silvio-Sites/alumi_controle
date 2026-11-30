# TODO — Vendas do Mês

## Registar e persistir vendas

- [x] O utilizador consegue registar cada venda com data, valor, nome do cliente, estado de pagamento e método de pagamento.
- [x] Os métodos disponíveis são Pix, débito, crédito e dinheiro.
- [x] O valor é apresentado e guardado em reais com precisão de cêntimos.
- [x] As vendas ficam armazenadas de forma persistente para consulta posterior.
- [x] Cada nova venda pode guardar uma observação opcional.

## Consultar o mês e o resumo financeiro

- [x] O painel apresenta uma lista mensal de todas as vendas registadas, organizada por data.
- [x] O resumo apresenta total vendido, quantidade de vendas e valores por método de pagamento.
- [x] O utilizador consegue filtrar por mês, estado de pagamento, método de pagamento e pesquisar pelo nome do cliente.
- [x] O botão “Fechamento do mês” soma todas as vendas e apresenta os valores por dia e por forma de pagamento.

## Confirmar e corrigir pagamentos

- [x] Cada venda por conferir pode ser marcada como conferida diretamente na lista.
- [x] Cada venda conferida pode ser reaberta para corrigir a conferência.

## Editar e apagar registos

- [x] O utilizador consegue editar uma venda existente através do mesmo formulário.
- [x] O utilizador consegue eliminar uma venda existente após confirmação.

## Entrega técnica

- [x] O painel é responsivo e utilizável em telemóvel e computador.
- [x] A rota `/` está declarada em `public/manus-routes.json`.
- [x] O servidor é executado pelo comando gerido `pnpm dev` na porta 3000.
