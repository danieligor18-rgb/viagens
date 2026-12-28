import { expect, test, type Page } from "@playwright/test";
import { CLARA } from "../local-supabase";
import { signIn } from "./helpers";

async function pickCity(page: Page, label: string, query: string, city: string) {
  await page.getByLabel(label, { exact: true }).fill(query);
  await page.getByRole("option", { name: city, exact: true }).click();
  await expect(page.getByLabel(label, { exact: true })).toHaveValue(city);
}

test("voo que cruza fusos, conexão, hospedagem, atividade e roteiro", async ({ page, context }, info) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await signIn(page, `${info.project.name}-${CLARA}`);

  await page.getByRole("link", { name: "Nova viagem" }).click();
  await page.getByLabel("Nome da viagem").fill("Japão");
  await page.getByLabel("Início").fill("2027-04-15");
  await page.getByLabel("Fim").fill("2027-04-20");
  await page.getByRole("button", { name: "Salvar viagem" }).click();
  await page.getByRole("link", { name: "Reservas", exact: true }).click();

  // Primeiro trecho: chega no dia seguinte, em outro fuso.
  await page.getByRole("link", { name: "Novo transporte" }).click();
  await page.getByLabel("Localizador", { exact: true }).fill("abc123");
  await page.getByLabel("Origem").fill("São Paulo (GRU)");
  await page.getByLabel("Data e hora da partida").fill("2027-04-15T20:30");
  await page.getByLabel("Destino").fill("Doha (DOH)");
  await page.getByLabel("Data e hora da chegada").fill("2027-04-15T17:00");
  await pickCity(page, "Fuso da chegada", "doh", "Doha");
  await page.getByRole("button", { name: "Salvar transporte" }).click();
  await expect(page.getByText("A chegada precisa ser depois da partida.")).toBeVisible();
  await expect(page.getByLabel("Data e hora da chegada")).toBeFocused();
  await expect(page.getByLabel("Fuso da chegada")).toHaveValue("Doha");
  await page.getByLabel("Data e hora da chegada").fill("2027-04-16T17:00");
  await page.screenshot({ path: info.outputPath("form.png"), fullPage: true });
  await page.getByRole("button", { name: "Salvar transporte" }).click();

  await expect(page.getByText("20:30")).toBeVisible();
  await expect(page.getByText("17:00")).toBeVisible();
  await expect(page.getByText("+1 dia")).toBeVisible();
  await expect(page.getByText("14 h 30 min")).toBeVisible();

  // Conexão: já vem com localizador, origem e fuso do trecho anterior.
  await page.getByRole("link", { name: "Adicionar conexão" }).click();
  await expect(page.getByLabel("Localizador", { exact: true })).toHaveValue("ABC123");
  await expect(page.getByLabel("Origem")).toHaveValue("Doha (DOH)");
  await expect(page.getByLabel("Fuso da partida")).toHaveValue("Doha");
  await page.getByLabel("Data e hora da partida").fill("2027-04-16T20:00");
  await page.getByLabel("Destino").fill("Tóquio (NRT)");
  await page.getByLabel("Data e hora da chegada").fill("2027-04-17T12:00");
  await pickCity(page, "Fuso da chegada", "toquio", "Tóquio");
  await page.getByRole("button", { name: "Salvar transporte" }).click();
  await expect(page.getByText("São Paulo (GRU) a Tóquio (NRT): 1 conexão, 27 h 30 min no total")).toBeVisible();
  await expect(page.getByText("Conexão em Doha (DOH): 3 h")).toBeVisible();

  await page.getByRole("button", { name: "Copiar localizador ABC123" }).click();
  await expect(page.getByText("Copiado").first()).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("ABC123");

  // Hospedagem que passa do fim da viagem: aceita, com aviso.
  await page.getByRole("link", { name: "Nova hospedagem" }).click();
  await page.getByLabel("Nome", { exact: true }).fill("Hotel Shinjuku");
  await expect(page.getByLabel("Fuso do local")).toHaveValue("Doha");
  await pickCity(page, "Fuso do local", "osaka", "Osaka");
  await page.getByLabel("Check-in").fill("2027-04-17T15:00");
  await page.getByLabel("Check-out").fill("2027-04-21T11:00");
  await page.getByLabel("Cancelamento grátis até").fill("2027-04-10T18:00");
  await page.getByRole("button", { name: "Salvar hospedagem" }).click();
  await expect(page.getByText("Fora do período da viagem")).toBeVisible();
  await expect(page.getByText("Cancelamento grátis até 10/04/2027, 18:00 (hora de Tóquio)")).toBeVisible();
  await page.screenshot({ path: info.outputPath("reservas.png"), fullPage: true });

  await page.getByRole("link", { name: "Roteiro", exact: true }).click();
  await page.getByRole("link", { name: "Nova atividade" }).click();
  await page.getByLabel("Título").fill("Jantar");
  await page.getByLabel("Data", { exact: true }).fill("2027-04-17");
  await page.getByLabel("Hora", { exact: true }).fill("19:30");
  await page.getByLabel("Status").selectOption("a_confirmar");
  await page.getByRole("button", { name: "Salvar atividade" }).click();

  const day = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "17/04/2027" }) });
  await expect(day.getByRole("listitem")).toHaveText([/12:00.*Chegada em Tóquio/, /15:00.*Check-in: Hotel Shinjuku/, /19:30.*Jantar/]);
  await expect(day.getByText("Noite em Hotel Shinjuku")).toBeVisible();
  await page.screenshot({ path: info.outputPath("roteiro.png"), fullPage: true });

  // Cancelar tira do roteiro, mas a reserva continua na lista.
  await day.getByRole("link", { name: /Check-in/ }).click();
  await page.getByLabel("Status").selectOption("cancelada");
  await page.getByRole("button", { name: "Salvar hospedagem" }).click();
  await expect(page.getByRole("heading", { name: "Hotel Shinjuku" })).toBeVisible();
  await expect(page.getByText("Cancelada")).toBeVisible();
  await page.getByRole("link", { name: "Roteiro", exact: true }).click();
  await expect(page.getByText("Jantar")).toBeVisible();
  await expect(page.getByText("Hotel Shinjuku")).toHaveCount(0);

  await page.getByRole("link", { name: "Resumo" }).click();
  await expect(page.getByText("2 transportes, 1 hospedagem, 1 atividade", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Excluir viagem" }).click();
  await expect(page.getByRole("dialog").getByText("além de 2 transportes, 1 hospedagem, 1 atividade")).toBeVisible();
});
