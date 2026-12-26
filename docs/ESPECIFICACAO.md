# Sistema pessoal de viagens

Crie um aplicativo web para eu organizar minhas viagens: datas, voos, hospedagens, roteiro e financeiro. Vou usar no computador para planejar e no celular durante a viagem.

## Como trabalhar

- Implemente uma fase por vez, na ordem deste documento. Ao fim de cada fase, rode os testes, diga como eu verifico o resultado e espere meu ok.
- Antes de escrever código, apresente um plano curto da Fase 1 e pergunte só o que for realmente bloqueante. No resto, escolha a opção mais simples e me avise.
- Não implemente itens da seção "Fora do escopo inicial".
- Não sou necessariamente programador: quando eu precisar fazer algo (criar conta, copiar chave), explique passo a passo.
- Salve este documento como `docs/ESPECIFICACAO.md` e crie um `CLAUDE.md` com comandos, convenções e decisões tomadas.

## Tecnologia

- Next.js (App Router), TypeScript em modo estrito e Tailwind CSS
- Supabase para banco Postgres, login e arquivos
- Zod para validação; Vitest para testes de regras; Playwright para os fluxos principais
- Instalável no celular como PWA
- Publicação na Vercel, somente quando eu pedir

Use versões estáveis atuais e consulte a documentação oficial em caso de dúvida.

## Regras gerais

- Interface em português do Brasil, datas em dd/mm/aaaa, hora em 24h e moeda principal BRL.
- Projetado primeiro para celular, com modo claro e escuro.
- Um único usuário por enquanto, mas toda tabela tem `user_id` e Row Level Security ativa: cada usuário só acessa os próprios dados.
- Arquivos em bucket privado, abertos por link temporário.
- Chaves em `.env.local`, fora do Git. Forneça um `.env.example`.
- Nunca armazenar número completo de cartão, CVV ou senhas.
- Pedir confirmação antes de excluir. Excluir uma viagem avisa o que será apagado junto.

## Dados

**Viagem:** nome, destinos, data de início e fim, motivo (lazer, trabalho, família, outro), status (ideia, planejada, confirmada, concluída, cancelada), orçamento total em BRL, notas.

**Viajante:** nome; ligado a uma ou mais viagens.

**Transporte:** viagem, tipo (voo, trem, ônibus, carro, outro), empresa, número, localizador, origem, destino, partida, chegada, assento, bagagem, status, notas. Voos com conexão são vários trechos ligados ao mesmo localizador.

**Hospedagem:** viagem, nome, endereço, check-in, check-out, código da reserva, prazo de cancelamento grátis, contato, status, notas.

**Atividade:** viagem, título, data, hora opcional, local, código da reserva, link, notas.

**Despesa:** viagem, descrição, categoria (passagem, hospedagem, alimentação, transporte local, passeios, compras, seguro, documentos, outros), data, valor original, moeda, cotação, percentual de IOF, valor final em BRL, forma de pagamento, reserva relacionada (opcional), notas.

**Parcela:** despesa, número, vencimento, valor em BRL, data de pagamento (vazia se não foi paga).

**Orçamento por categoria:** viagem, categoria, valor em BRL.

**Documento:** viagem, reserva relacionada (opcional), nome, arquivo.

**Tarefa:** viagem, título, prazo, concluída.

## Regras de negócio

1. **Dinheiro:** nunca usar ponto flutuante. Guardar valores como inteiros na menor unidade da moeda, respeitando moedas sem centavos, como o iene. Guardar cotação e IOF como decimais exatos.
2. **Conversão:** valor em BRL = valor original x cotação x (1 + IOF/100), arredondado para centavos. Cotação e IOF são digitados e editáveis por despesa; não fixar uma alíquota no código. Alterar uma despesa não recalcula as outras.
3. **Parcelas:** toda despesa tem ao menos uma. A soma deve ser igual ao total; a diferença de arredondamento vai para a última. Vencimento no dia 31 cai no último dia dos meses mais curtos.
4. **Pago e a pagar:** calculados pelas parcelas. Uma parcela não paga e com vencimento anterior a hoje aparece como vencida.
5. **Orçamento:** gasto comprometido = soma de todas as despesas, pagas ou não. Avisar ao atingir 80% e ao ultrapassar 100%, no total e por categoria. Se a soma das categorias for maior que o total, avisar sem impedir.
6. **Fusos:** guardar o instante em UTC e o fuso IANA do local de partida e de chegada. Exibir a hora local de cada lugar, indicar "+1 dia" quando couber e calcular a duração pelos instantes reais.
7. **Datas da viagem:** o fim não pode ser anterior ao início. Reservas fora do período são permitidas, com aviso.
8. **Cancelamentos:** uma reserva cancelada sai da linha do tempo, mas suas despesas permanecem até eu removê-las.

## Telas

1. **Início:** próxima viagem com contagem regressiva; próximos compromissos; parcelas vencidas e dos próximos 30 dias; cancelamentos grátis que terminam em até 7 dias; tarefas pendentes.
2. **Viagens:** cartões com busca e filtro por status e ano.
3. **Detalhe da viagem**, com abas:
   - **Resumo:** datas, viajantes, orçado x gasto, pendências
   - **Roteiro:** linha do tempo por dia com transportes, hospedagens e atividades
   - **Reservas:** transportes e hospedagens, com botão para copiar o localizador
   - **Financeiro:** despesas, categorias, parcelas e orçamento
   - **Documentos** e **Tarefas**
4. **Financeiro geral:** total por ano, viagem e categoria; calendário de parcelas a pagar; custo por dia e por viajante de cada viagem.
5. **Configurações:** perfil, moeda e IOF sugeridos em novas despesas, exportação dos dados.

**Lançamento rápido de despesa:** botão sempre visível no celular. Pede só valor, moeda, categoria e descrição; o resto vem preenchido com a viagem em andamento, a data de hoje e a última cotação usada naquela moeda. Meta: registrar um gasto em menos de 10 segundos.

## Fases

### Fase 1: base e viagens
Projeto, login, banco com migrações e RLS, layout, criar/editar/excluir viagens e viajantes.
**Pronto quando:** consigo entrar, cadastrar uma viagem, vê-la no celular e um segundo usuário de teste não consegue acessá-la.

### Fase 2: reservas e roteiro
Transportes, conexões, hospedagens, atividades e linha do tempo.
**Pronto quando:** um voo que cruza fusos e chega no dia seguinte mostra horários locais e duração corretos.

### Fase 3: financeiro
Despesas, moedas, IOF, parcelas, orçamento, lançamento rápido e financeiro geral.
**Pronto quando:** há testes para as regras 1 a 5, incluindo R$ 100,00 em 3 parcelas (33,33 + 33,33 + 33,34).

### Fase 4: painel, documentos e tarefas
Tela inicial, envio de PDF e imagem de até 10 MB, tarefas e modelos de checklist reutilizáveis.
**Pronto quando:** o painel mostra corretamente os prazos e consigo abrir um cartão de embarque no celular.

### Fase 5: acabamento
PWA, consulta offline do roteiro e das reservas já carregados, exportação de despesas em CSV e de todos os dados em JSON, acessibilidade, dados de exemplo e publicação.
**Pronto quando:** consigo consultar o roteiro em modo avião e exportar meus dados.

## Fora do escopo inicial

Milhas, divisão de gastos entre viajantes, cotação automática, notificações push ou por e-mail, leitura automática de e-mails de reserva, status de voo em tempo real, compartilhamento da viagem e integração com bancos. Não crie código para esses itens agora.

## Comece assim

Leia o documento inteiro, aponte contradições se houver e apresente o plano da Fase 1.
