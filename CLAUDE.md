# Viagens

Sistema pessoal de viagens. A especificação está em `docs/ESPECIFICACAO.md`; o passo a passo das contas, em `docs/CONFIGURACAO.md`.

@AGENTS.md

## Como trabalhar

- Uma fase por vez. Ao fim de cada uma: rodar os testes, dizer como verificar e esperar o ok da pessoa.
- A pessoa não é necessariamente programadora: explicar passo a passo o que ela precisar fazer.
- Não implementar itens de "Fora do escopo inicial". Publicar na Vercel só com pedido dela.
- **Situação:** todas as fases (1 a 5) no ar em https://viagens-rosy.vercel.app; Fase 5 aguardando o ok da pessoa.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Abre em http://localhost:3000 (usa `.env.local`) |
| `npm run lint` / `npm run typecheck` | Verificações estáticas |
| `npm test` | Testes das regras, sem banco |
| `npm run db:start` | Supabase local (precisa de Docker) |
| `npm run test:db` | RLS e regras do banco, no Supabase local |
| `npm run test:e2e` | Fluxos no navegador; compila e usa o Supabase local |
| `npm run db:types` | Regera `src/lib/supabase/types.ts` após mudar o banco |

Na nuvem do Claude Code, inicie o Docker com `dockerd` e baixe as imagens pelo Docker Hub:
`SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io npx supabase start -x studio,realtime,imgproxy,edge-runtime,logflare,vector,supavisor,postgres-meta,mailpit`

## Convenções

- Código em inglês; interface, comentários e documentação em português.
- `src/lib/rules/`: regras puras, sem banco nem React, todas com teste em `tests/unit`.
- Leitura em `data.ts`, gravação em `actions.ts` (validada com Zod), ambos por `requireUser()`.
- Dinheiro em inteiros na menor unidade; nunca passar por ponto flutuante. Datas sem hora são texto ISO.
- Toda tabela: `user_id`, RLS, política "somente o dono", `grant` só para `authenticated`, e chaves
  estrangeiras compostas com `user_id`. Incluir a tabela em `tests/db/rls.test.ts`.
- Em tabelas de ligação, `user_id` entra na chave primária; sem isso a API não reconhece a relação.
- Migração já aplicada no projeto real não se edita: criar outra.
  Aplicar pelo conector do Supabase e dar ao arquivo a mesma versão que ele registrar.
- Só a chave pública (`sb_publishable_`) entra no app. Nunca a secreta.
- Horários: guardar instante UTC + fuso IANA e converter só com `src/lib/rules/timezones.ts`. Em formulários, `TimeZoneField`.
- Exclusão sempre por `ConfirmDelete`, listando o que será apagado. Atualizar o texto da viagem a cada fase.

## Decisões

- Sem cadastro público; usuários são criados no painel do Supabase.
- `cacheComponents` desligado: todos os dados são privados e lidos a cada acesso.
- Datas de início e fim são obrigatórias, inclusive em viagens com status "ideia".
- O status da viagem só muda manualmente.
- A busca ignora acentos e é feita no servidor do app sobre a lista completa.
- O filtro de ano inclui viagens que atravessam a virada nos dois anos.
- O tema fica em cookie e vale por aparelho.
- O app roda na região `gru1` da Vercel (São Paulo), a mesma do banco. Cada push na `main` publica.
- Status de transporte, hospedagem e atividade: a confirmar, confirmada ou cancelada.
- Conexão: mesmo localizador, espera menor que 24 h e sem voltar ao ponto de partida (isso é a volta).
- Hora que não existe (início do horário de verão) é recusada; hora repetida (fim) vale a primeira.
- Atividade guarda data e hora locais, pois a hora é opcional. Sem hora, aparece no começo do dia.
- Reserva fora do período da viagem é aceita e sinalizada em Reservas e no Roteiro.

- Reembolso é despesa de valor negativo, que diminui os totais.
- Despesa e parcelas são gravadas juntas por `save_expense`; o banco recusa soma diferente do total.
- Mudar valor ou número de parcelas recalcula todas, mantendo as datas de pagamento.
- Cotação e IOF são `numeric` lidos como texto (`::text`); a conta usa BigInt. Casas de cada moeda em `currencies.ts`.
- Lançamento rápido (`/lancar`): viagem em andamento, senão a próxima, senão a última; uma parcela, já paga;
  última cotação da moeda e última forma de pagamento.
- "Hoje" segue o fuso do aparelho, gravado no cookie `fuso`; use `getToday()`.
- Gastos de viagem cancelada continuam nos totais, com indicação. Total por ano usa a data da despesa.
- Excluir uma reserva mantém a despesa e os documentos ligados a ela.
- Arquivos: bucket privado `documentos`, caminho `usuário/viagem/arquivo`. O aparelho envia direto ao Supabase por
  URL assinada (a Vercel limita o corpo a 4,5 MB) e abre por `/documentos/[id]`, que gera um link de 5 minutos.
- O banco não apaga arquivos: excluir documento ou viagem remove os arquivos antes, pela API de Storage.
- Modelo de checklist é uma lista de textos; usar um modelo copia para a viagem só o que ela ainda não tem.
- Painel: viagem cancelada não mostra compromissos nem tarefas, mas suas parcelas continuam aparecendo.
- Viajantes e modelos ficam em Ajustes, para o menu caber no celular.
- Sem internet: `public/sw.js` guarda no aparelho Início, lista, a próxima viagem e as viagens abertas, com os
  documentos. Internet primeiro; a cópia entra se ela falhar ou passar de 4 s. Só leitura.
- `KeepOffline` renova as cópias quando o servidor redesenha a página; `ClearOffline`, em `/entrar`, apaga tudo.
- Mudou a estratégia do `sw.js`? Aumente a versão no nome do cache. Aba nova da viagem entra em `TABS` e em `TRIP`.
- Tabela nova entra em `exportar/dados/route.ts`. O CSV usa ponto e vírgula e vírgula decimal (Excel em português).
- Telas novas entram na lista de acessibilidade de `tests/e2e/acabamento.spec.ts`.
