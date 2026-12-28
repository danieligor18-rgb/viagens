# Configuração, passo a passo

Os nomes dos menus podem mudar um pouco com o tempo.

## 1. Criar o projeto no Supabase

1. Entre em https://supabase.com e crie uma conta.
2. Clique em **New project**, dê o nome `viagens` e escolha a região **South America (São Paulo)**.
3. Gere uma senha para o banco e guarde-a no seu gerenciador de senhas.
4. Espere o projeto terminar de ser criado.

## 2. Bloquear o cadastro público

Em **Authentication → Sign In / Providers**, desligue **Allow new users to sign up** e salve.

## 3. Criar os usuários

Em **Authentication → Users → Add user → Create new user**:

1. Crie o seu, com seu e-mail e uma senha forte, marcando **Auto Confirm User**.
2. Crie um segundo, com outro e-mail, para testar que ele não vê suas viagens.

## 4. Pegar os dois valores do aplicativo

No topo do projeto, clique em **Connect** e copie:

- **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
- **Publishable key** (começa com `sb_publishable_`) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Esses dois podem ficar no aplicativo. A chave **secret** nunca deve ser copiada para cá.

## 5. Instalar no celular

- **iPhone (Safari):** abra o site, toque em **Compartilhar** e em **Adicionar à Tela de Início**.
- **Android (Chrome):** abra o site, toque nos três pontos e em **Instalar app** ou **Adicionar à tela inicial**.

Entre na conta dentro do aplicativo instalado e abra o **Início** uma vez com internet.
