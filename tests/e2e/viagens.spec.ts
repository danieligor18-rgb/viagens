import { expect, test, type Page } from "@playwright/test";
import { ANA, BIA, PASSWORD } from "../local-supabase";

async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
}

test("visitante é levado à entrada e senha errada é recusada", async ({ page }) => {
  await page.goto("/viagens");
  await expect(page).toHaveURL(/\/entrar$/);
  await signIn(page, ANA, "senha-errada");
  await expect(page.getByText("E-mail ou senha incorretos.")).toBeVisible();
});

test("cadastrar, editar, filtrar e excluir; outro usuário não acessa", async ({ page, browser }, info) => {
  const project = info.project.name;
  await signIn(page, `${project}-${ANA}`);
  await expect(page.getByText("Para onde vamos?")).toBeVisible();

  await page.getByRole("link", { name: "Viajantes" }).click();
  await page.getByLabel("Novo viajante").fill("Caio");
  await page.getByRole("button", { name: "Adicionar" }).click();
  await expect(page.getByText("Caio foi adicionado")).toBeVisible();
  await expect(page.getByLabel("Novo viajante")).toHaveValue("");

  // Erros aparecem no campo e o que foi digitado continua lá.
  await page.getByRole("link", { name: "Viagens", exact: true }).click();
  await page.getByRole("link", { name: "Nova viagem" }).click();
  await page.getByLabel("Nome da viagem").fill("Férias no Japão");
  await page.getByLabel("Destinos").fill("Tóquio, Quioto");
  await page.getByLabel("Início").fill("2027-04-15");
  await page.getByLabel("Fim").fill("2027-04-01");
  await page.getByLabel("Status").selectOption("confirmada");
  await page.getByLabel("Orçamento total (R$)").fill("20.000,50");
  await page.getByLabel("Caio").check();
  await page.getByRole("button", { name: "Salvar viagem" }).click();
  await expect(page.getByText("O fim não pode ser anterior ao início.")).toBeVisible();
  await expect(page.getByLabel("Status")).toHaveValue("confirmada");
  await expect(page.getByLabel("Caio")).toBeChecked();

  await page.getByLabel("Fim").fill("2027-04-30");
  await page.getByRole("button", { name: "Salvar viagem" }).click();
  await expect(page.getByRole("heading", { name: "Férias no Japão" })).toBeVisible();
  await expect(page.getByText("15/04/2027 a 30/04/2027 (16 dias)")).toBeVisible();
  await expect(page.getByText("R$ 20.000,50")).toBeVisible();
  await expect(page.getByText("Caio", { exact: true })).toBeVisible();
  const url = page.url();
  await page.screenshot({ path: info.outputPath("detalhe.png") });

  // Outro usuário: nem na lista, nem pelo endereço direto, nem na edição.
  const otherContext = await browser.newContext();
  const other = await otherContext.newPage();
  await signIn(other, `${project}-${BIA}`);
  await expect(other.getByText("Para onde vamos?")).toBeVisible();
  for (const address of [url, `${url}/editar`]) {
    await other.goto(address);
    await expect(other.getByText("Não encontramos esta página")).toBeVisible();
    await expect(other.getByText("Japão")).toHaveCount(0);
  }
  await otherContext.close();

  await page.getByRole("link", { name: "Editar", exact: true }).click();
  await expect(page.getByLabel("Orçamento total (R$)")).toHaveValue("20.000,50");
  await page.getByLabel("Nome da viagem").fill("Japão na primavera");
  await page.getByRole("button", { name: "Salvar viagem" }).click();
  await expect(page.getByRole("heading", { name: "Japão na primavera" })).toBeVisible();

  await page.getByRole("link", { name: "Todas as viagens" }).click();
  await page.getByLabel("Buscar por nome ou destino").fill("toquio");
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(page).toHaveURL(/busca=toquio/);
  await expect(page.getByRole("link", { name: "Japão na primavera" })).toBeVisible();
  await page.screenshot({ path: info.outputPath("lista.png") });
  await page.getByLabel("Status").selectOption("ideia");
  await expect(page.getByText("Nenhuma viagem com esses filtros.")).toBeVisible();
  await page.getByRole("link", { name: "Limpar filtros" }).click();

  await page.getByRole("link", { name: "Japão na primavera" }).click();
  await page.getByRole("button", { name: "Excluir viagem" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Os viajantes (Caio) continuam cadastrados.")).toBeVisible();
  await page.screenshot({ path: info.outputPath("excluir.png") });
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await expect(page.getByRole("heading", { name: "Japão na primavera" })).toBeVisible();
  await page.getByRole("button", { name: "Excluir viagem" }).click();
  await dialog.getByRole("button", { name: "Excluir" }).click();
  await expect(page.getByText("Para onde vamos?")).toBeVisible();

  await page.getByRole("link", { name: "Configurações" }).click();
  await page.getByLabel("Aparência").selectOption("escuro");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Configurações salvas.")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "escuro");
  await expect(page.getByLabel("Aparência")).toHaveValue("escuro");
  await page.screenshot({ path: info.outputPath("escuro.png") });
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/entrar$/);
});
