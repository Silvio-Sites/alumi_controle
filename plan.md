# Plano — Vendas do Mês

## Objetivo

Criar um painel web em português, protegido por uma palavra-passe de acesso, para registar, consultar e acompanhar todas as vendas do mês. Cada venda terá data, valor, nome do cliente, método de pagamento e estado de pagamento, com armazenamento persistente na base de dados.

## Abordagem de implementação

- **Frontend:** React + TypeScript + Tailwind, com uma única página responsiva e foco em operação rápida.
- **Backend:** tRPC/Express valida uma sessão segura por cookie, criada depois da palavra-passe do painel, e protege os procedimentos de vendas e fechamentos.
- **Dados:** tabela `sales` em Drizzle/MySQL, guardando o valor em cêntimos para evitar erros de arredondamento. A base continua a ser a persistência das vendas; o Supabase fornece o acesso autenticado.
- **Filtros e resumo:** o frontend carrega as vendas e calcula o resumo do mês selecionado, filtros e totais por método de pagamento.
- **Rotas:** apenas `/`; manifesto de rotas servido em `public/manus-routes.json`.

## Acesso e reinício da base

- O frontend apresenta um campo visível de palavra-passe e o servidor cria uma sessão segura por cookie após a validação.
- O botão de saída termina a sessão local; sem sessão, o backend rejeita as operações de vendas e fechamentos.
- A limpeza inicial confirmada pelo proprietário removeu todas as linhas de `sales` e `monthClosures`, preservando o esquema, utilizadores e código. O mês inicial volta a ser o mês atual do dispositivo.

## Estrutura do projeto

- `drizzle/schema.ts`: tabela de utilizadores do starter e tabela `sales`.
- `server/db.ts`: operações de leitura e escrita de vendas e helpers já existentes de utilizadores.
- `server/routers.ts`: API tRPC `sales` para as ações do painel.
- `client/src/pages/Home.tsx`: painel, formulário, filtros, tabela e estados vazios.
- `client/src/index.css`: tokens de cor, tipografia, layout, estados e responsividade.
- `public/manus-routes.json`: declaração da rota principal.

## Design

### Estilos considerados

1. **Livro-caixa editorial contemporâneo** — 0,06
2. **Dashboard azul corporativo** — 0,04
3. **Minimalismo monocromático industrial** — 0,08

### Escolha: Livro-caixa editorial contemporâneo

- **Design Movement:** editorial utilitário, inspirado em cadernos de caixa e pequenas lojas, com acabamento digital limpo.
- **Core Principles:** leitura imediata; ação principal evidente; dados agrupados por significado; calor humano sem decoração excessiva.
- **Color Philosophy:** fundo marfim para reduzir a sensação de software frio; verde profundo como assinatura de confiança e confirmação; coral queimado apenas para alertas e valores pendentes; amarelo suave para estados em aberto.
- **Layout Paradigm:** cabeçalho compacto e assimétrico; bloco de resumo em faixa horizontal; formulário numa coluna de apoio e lista de vendas como área dominante.
- **Signature Elements:** pequeno monograma “VM” no selo da marca; etiqueta de mês com cantos arredondados; linhas de venda com indicadores de estado e microtexto descritivo.
- **Interaction Philosophy:** todos os controlos devem explicar o que fazem; confirmar deve ser uma ação de um clique; editar reabre o registo no formulário; eliminar pede confirmação nativa.
- **Animation:** entradas suaves de cartões; transições curtas em botões e filtros; sem animações contínuas que distraiam durante a operação.
- **Typography System:** Manrope para interface e números, Fraunces para o título editorial; hierarquia com números grandes, rótulos curtos e meta-informação discreta.
- **Brand Essence:** o caderno digital para não perder nenhuma venda — claro, rápido, confiável. Personalidade: próximo, organizado, seguro.
- **Brand Voice:** CTAs diretos (“Registar venda”, “Confirmar pagamento”); microcopy tranquilizadora (“Tudo guardado neste mês”).
- **Wordmark & Logo:** selo circular “VM” acompanhado de “Vendas do mês”, com sublinhado coral fino.
- **Signature Brand Color:** verde oliva profundo `#1F5C4A`.

## Comportamento

O mês selecionado por defeito é o mês atual. O formulário começa com a data de hoje, o método Pix e o estado “Pendente”. Ao criar ou editar uma venda, a lista e os totais são atualizados. A tabela permite confirmar vendas pendentes, reabrir vendas confirmadas, editar e eliminar. O resumo mostra total vendido, vendas confirmadas, valores pendentes e repartição por Pix, débito, crédito e dinheiro.
