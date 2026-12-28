import { expect, test, type Page } from "@playwright/test";
import { DAVI } from "../local-supabase";
import { signIn } from "./helpers";

const iso = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
const br = (date: string) => date.split("-").reverse().join("/");
const total = (page: Page, term: string) =>
  page.locator("dl > div").filter({ has: page.getByText(term, { exact: true }) }).locator("dd");

test.use({ timezoneId: "America/Sao_Paulo" });

test("parcelas, orçamento, lançamento rápido em moeda estrangeira e financeiro geral", async ({ page }, info) => {
  await signIn(page, `${info.project.name}-${DAVI}`);

  await page.getByRole("link", { name: "Ajustes" }).click();
  await page.getByLabel("IOF sugerido (%)", { exact: true }).fill("3,5");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Ajustes salvos.")).toBeVisible();

  await page.getByRole("link", { name: "Viagens", exact: true }).click();
  await page.getByRole("link", { name: "Nova viagem" }).click();
  await page.getByLabel("Nome da viagem", { exact: true }).fill("Orlando");
  await page.getByLabel("Início", { exact: true }).fill(iso(-1));
  await page.getByLabel("Fim", { exact: true }).fill(iso(8));
  await page.getByLabel("Orçamento total (R$)", { exact: true }).fill("1.000,00");
  await page.getByRole("button", { name: "Salvar viagem" }).click();
  await page.getByRole("navigation", { name: "Seções da viagem" }).getByRole("link", { name: "Financeiro" }).click();

  // R$ 100,00 em 3 parcelas, a primeira já vencida.
  await page.getByRole("link", { name: "Nova despesa" }).click();
  await page.getByLabel("Valor", { exact: true }).fill("100");
  await page.getByLabel("Descrição", { exact: true }).fill("Passagem aérea");
  await page.getByLabel("Data", { exact: true }).fill(iso(-2));
  await page.getByLabel("Número de parcelas", { exact: true }).fill("3");
  await page.getByRole("button", { name: "Salvar despesa" }).click();
  await expect(total(page, "Comprometido")).toHaveText("R$ 100,00");
  await expect(total(page, "Vencido")).toHaveText("R$ 33,33");
  await page.getByText("3 parcelas, 0 pagas").click();
  await expect(page.getByText(/^R\$\s33,33\s/)).toHaveCount(2);
  await expect(page.getByText(/^R\$\s33,34\s/)).toHaveCount(1);
  await page.getByRole("button", { name: "Marcar como paga: Passagem aérea, parcela 1" }).click();
  await expect(page.getByText(`Paga em ${br(iso(0))}`)).toBeVisible();
  await expect(total(page, "Pago")).toHaveText("R$ 33,33");
  await expect(total(page, "A pagar")).toHaveText("R$ 66,67");
  await expect(total(page, "Vencido")).toHaveText("R$ 0,00");

  // Orçamento por categoria acima do total: avisa, mas aceita.
  await page.getByRole("link", { name: "Definir por categoria" }).click();
  await page.getByLabel("Passagem", { exact: true }).fill("120");
  await page.getByLabel("Alimentação", { exact: true }).fill("900,00");
  await page.getByRole("button", { name: "Salvar orçamento" }).click();
  await expect(page.getByText("As categorias somam R$ 1.020,00, acima do orçamento total de R$ 1.000,00.")).toBeVisible();
  await expect(page.getByText("Atenção: 83% do orçamento usado")).toBeVisible();

  // Lançamento rápido em dólar: cotação digitada uma vez, sugerida na próxima.
  await page.getByRole("link", { name: "Lançar" }).click();
  await expect(page.getByRole("heading", { name: "Lançar despesa" })).toBeVisible();
  await expect(page.getByRole("main").getByText("Orlando", { exact: true }).first()).toBeVisible();
  await page.getByLabel("Valor", { exact: true }).fill("200");
  await page.getByLabel("Moeda", { exact: true }).selectOption("USD");
  await page.getByRole("button", { name: "Salvar despesa" }).click();
  await expect(page.getByText("Digite a cotação, como 5,43.")).toBeVisible();
  await page.getByLabel("Cotação (R$)", { exact: true }).fill("5,00");
  await expect(page.getByLabel("IOF (%)", { exact: true })).toHaveValue("3,5");
  await expect(page.getByText("Total: R$ 1.035,00")).toBeVisible();
  await page.screenshot({ path: info.outputPath("lancar.png") });
  await page.getByRole("button", { name: "Salvar despesa" }).click();
  await expect(page.getByRole("heading", { name: "Alimentação" })).toBeVisible();
  await expect(page.getByText("USD 200,00, cotação 5, IOF 3,5%")).toBeVisible();
  await expect(page.getByText("Passou R$ 135,00 do orçamento")).toHaveCount(2);
  await page.screenshot({ path: info.outputPath("viagem.png"), fullPage: true });

  await page.getByRole("link", { name: "Lançar" }).click();
  await page.getByLabel("Moeda", { exact: true }).selectOption("USD");
  await expect(page.getByLabel("Cotação (R$)", { exact: true })).toHaveValue("5");

  // Editar para reembolso parcial: não mexe na outra despesa.
  await page.getByLabel("Moeda", { exact: true }).selectOption("BRL");
  await page.getByLabel("Valor", { exact: true }).fill("35,00");
  await page.getByLabel("Descrição", { exact: true }).fill("Estorno");
  await page.getByRole("button", { name: "Salvar despesa" }).click();
  await expect(total(page, "Comprometido")).toHaveText("R$ 1.170,00");
  const card = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Estorno" }) });
  await card.getByRole("link", { name: "Editar despesa" }).click();
  await page.getByLabel(/É um reembolso/).check();
  await page.screenshot({ path: info.outputPath("editar.png"), fullPage: true });
  await page.getByRole("button", { name: "Salvar despesa" }).click();
  await expect(total(page, "Comprometido")).toHaveText("R$ 1.100,00");

  await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Financeiro" }).click();
  await expect(page.getByRole("heading", { name: "Parcelas a pagar" })).toBeVisible();
  await expect(page.getByText("Passagem aérea (2 de 3)")).toBeVisible();
  await expect(page.getByText("R$ 110,00 por dia")).toBeVisible();
  await page.screenshot({ path: info.outputPath("geral.png"), fullPage: true });
  await page.getByRole("button", { name: "Marcar como paga: Passagem aérea, parcela 2" }).click();
  await expect(page.getByText("Passagem aérea (2 de 3)")).toHaveCount(0);

  // Excluir despesa e conferir o aviso ao excluir a viagem.
  await page.getByRole("link", { name: "Orlando" }).first().click();
  await card.getByRole("link", { name: "Editar despesa" }).click();
  await page.getByLabel("Pagamento da parcela 1", { exact: true }).fill("");
  await page.getByRole("button", { name: "Salvar pagamento da parcela 1" }).click();
  await expect(page.getByText("Pagamento salvo.")).toBeVisible();
  await page.getByRole("button", { name: "Excluir despesa" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Excluir" }).click();
  await expect(total(page, "Comprometido")).toHaveText("R$ 1.135,00");
  await page.getByRole("link", { name: "Resumo" }).click();
  await page.getByRole("button", { name: "Excluir viagem" }).click();
  await expect(page.getByRole("dialog").getByText("além de 2 despesas com as parcelas.")).toBeVisible();
});
