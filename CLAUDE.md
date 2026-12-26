# Viagens

Sistema pessoal de viagens. A especificação está em `docs/ESPECIFICACAO.md`; o passo a passo das contas, em `docs/CONFIGURACAO.md`.

@AGENTS.md

## Como trabalhar

- Uma fase por vez. Ao fim de cada uma: rodar os testes, dizer como verificar e esperar o ok da pessoa.
- A pessoa não é necessariamente programadora: explicar passo a passo o que ela precisar fazer.
- Não implementar itens de "Fora do escopo inicial". Publicar na Vercel só com pedido dela.
- **Situação:** Fases 1 e 2 no ar em https://viagens-rosy.vercel.app; Fase 2 aguardando o ok da pessoa.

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
`SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io npx supabase start -x studio,realtime,storage-api,imgproxy,edge-runtime,logflare,vector,supavisor,postgres-meta,mailpit`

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

### Combinadas para as próximas fases

- Lançamento rápido sem viagem em andamento sugere a próxima, com opção de trocar.
- Gastos de viagem cancelada continuam nos totais, com indicação. Total por ano usa a data da despesa.
- Perguntar antes da Fase 3: reembolsos. Antes da Fase 5: cartão de embarque offline.
