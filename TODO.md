# TODO — Vendas do Mês

## Autenticação e reinício da base

- [x] O painel exige uma sessão Supabase para consultar ou alterar vendas e fechamentos.
- [x] O utilizador consegue criar uma conta e entrar com email e palavra-passe através do Supabase Auth.
- [x] O utilizador consegue terminar a sessão no cabeçalho do painel.
- [x] As credenciais Supabase são injetadas pelo ambiente sem serem guardadas no código ou no repositório.
- [x] Todas as vendas antigas de todos os meses e todos os fechamentos mensais foram apagados após confirmação explícita, mantendo o código e o esquema da aplicação.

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
- [x] O fechamento pode ser impresso ou guardado como PDF através da impressão do navegador.
- [x] Fechar o mês arquiva o período e direciona o utilizador para iniciar o mês seguinte.
- [x] Meses fechados ficam protegidos contra novos lançamentos, edição e eliminação.

## Confirmar e corrigir pagamentos

- [x] Cada venda por conferir pode ser marcada como conferida diretamente na lista.
- [x] Cada venda conferida pode ser reaberta para corrigir a conferência.

## Editar e apagar registos

- [x] O utilizador consegue editar uma venda existente através do mesmo formulário.
- [x] O utilizador consegue eliminar uma venda existente após confirmação.

## Histórico e identidade

- [x] Existe uma base persistente com o histórico dos meses fechados, seus totais e quantidade de vendas.
- [x] O painel usa Alumicalhas como marca, com preto e laranja como cores principais e verde reservado para conferência.

## Entrega técnica

- [x] O painel é responsivo e utilizável em telemóvel e computador.
- [x] A rota `/` está declarada em `public/manus-routes.json`.
- [x] O servidor é executado pelo comando gerido `pnpm dev` na porta 3000.
