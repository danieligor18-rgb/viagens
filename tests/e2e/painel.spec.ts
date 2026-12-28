import { expect, test } from "@playwright/test";
import { EVA } from "../local-supabase";
import { signIn } from "./helpers";

const iso = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
const br = (date: string) => date.split("-").reverse().join("/");

test.use({ timezoneId: "America/Sao_Paulo" });

// Um PDF mínimo, completado até passar do limite de envio da hospedagem (4,5 MB).
const pdf = Buffer.concat([Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n%"), Buffer.alloc(5 * 1024 * 1024, 32)]);

test("painel com prazos, documento aberto por link temporário, tarefas e modelos", async ({ page, browser }, info) => {
  await signIn(page, `${info.project.name}-${EVA}`);
  await expect(page.getByText("Para onde vamos?")).toBeVisible();

  await page.getByRole("link", { name: "Nova viagem" }).click();
  await page.getByLabel("Nome da viagem").fill("Lisboa");
  await page.getByLabel("Início").fill(iso(12));
  await page.getByLabel("Fim").fill(iso(20));
  await page.getByRole("button", { name: "Salvar viagem" }).click();
  const sections = page.getByRole("navigation", { name: "Seções da viagem" });
  await sections.getByRole("link", { name: "Reservas" }).click();
  await page.getByRole("link", { name: "Nova hospedagem" }).click();
  await page.getByLabel("Nome", { exact: true }).fill("Hotel Chiado");
  await page.getByLabel("Cancelamento grátis até").fill(`${iso(7)}T18:00`);
  await page.getByRole("button", { name: "Salvar hospedagem" }).click();
  await sections.getByRole("link", { name: "Financeiro" }).click();
  await page.getByRole("link", { name: "Nova despesa" }).click();
  await page.getByLabel("Valor", { exact: true }).fill("300");
  await page.getByLabel("Descrição").fill("Sinal do hotel");
  await page.getByLabel("Data", { exact: true }).fill(iso(-3));
  await page.getByLabel("Número de parcelas").fill("3");
  await page.getByRole("button", { name: "Salvar despesa" }).click();

  // Documento ligado à hospedagem.
  await sections.getByRole("link", { name: "Documentos" }).click();
  await page.getByLabel("Arquivo").setInputFiles({ name: "nota.txt", mimeType: "text/plain", buffer: Buffer.from("x") });
  await page.getByRole("button", { name: "Guardar documento" }).click();
  await expect(page.getByText("Use um PDF ou uma imagem JPG, PNG ou WebP.")).toBeVisible();
  await page.getByLabel("Arquivo").setInputFiles({ name: "Cartão de embarque.pdf", mimeType: "application/pdf", buffer: pdf });
  await page.getByLabel("Reserva relacionada").selectOption({ label: "Hotel Chiado" });
  await page.getByRole("button", { name: "Guardar documento" }).click();
  await expect(page.getByText("Cartão de embarque foi guardado.")).toBeVisible();
  await expect(page.getByText("PDF, 5 MB, Hotel Chiado")).toBeVisible();
  await page.screenshot({ path: info.outputPath("documentos.png"), fullPage: true });
  const link = page.getByRole("link", { name: "Abrir Cartão de embarque" });
  const href = (await link.getAttribute("href"))!;
  const opened = await page.request.get(href);
  expect(opened.url()).toContain("/object/sign/documentos/");
  expect(opened.headers()["content-type"]).toBe("application/pdf");
  expect((await opened.body()).length).toBe(pdf.length);
  const visitor = await browser.newContext();
  expect((await visitor.request.get(new URL(href, page.url()).href)).url()).toMatch(/\/entrar$/);
  await visitor.close();
  await sections.getByRole("link", { name: "Reservas" }).click();
  await expect(link).toHaveAttribute("href", href);

  // Modelo e tarefas.
  await page.getByRole("link", { name: "Ajustes" }).click();
  await page.getByRole("link", { name: "Modelos de checklist" }).click();
  await page.getByLabel("Nome", { exact: true }).fill("Mala");
  await page.getByLabel("Itens", { exact: true }).fill("Passaporte\nCarregador\n\nCarregador");
  await page.getByRole("button", { name: "Criar modelo" }).click();
  await expect(page.getByText("2 itens")).toBeVisible();
  await page.getByRole("link", { name: "Viagens", exact: true }).click();
  await page.getByRole("link", { name: "Lisboa" }).click();
  await sections.getByRole("link", { name: "Tarefas" }).click();
  await page.getByLabel("Nova tarefa").fill("Passaporte");
  await page.getByLabel("Prazo (opcional)").fill(iso(-1));
  await page.getByRole("button", { name: "Adicionar", exact: true }).click();
  await expect(page.getByText(`Atrasada, prazo ${br(iso(-1))}`)).toBeVisible();
  await page.getByRole("button", { name: "Adicionar tarefas do modelo" }).click();
  await expect(page.getByText("1 tarefa adicionada.")).toBeVisible();
  await page.getByRole("checkbox", { name: "Carregador" }).check();
  await expect(page.getByRole("heading", { name: "Concluídas" })).toBeVisible();
  await page.screenshot({ path: info.outputPath("tarefas.png"), fullPage: true });

  // Painel.
  await page.getByRole("link", { name: "Início", exact: true }).click();
  await expect(page.getByText("Faltam 12 dias")).toBeVisible();
  await expect(page.getByText(`Até ${br(iso(7))}, 18:00 (hora de São Paulo)`)).toBeVisible();
  await expect(page.getByText("Check-in: Hotel Chiado")).toBeVisible();
  await expect(page.getByText("Sinal do hotel (1 de 3)")).toBeVisible();
  await expect(page.getByText(`Vencida, vence em ${br(iso(-3))}`)).toHaveCount(0);
  await expect(page.getByText(`Vencida em ${br(iso(-3))}`)).toBeVisible();
  await expect(page.getByText("Sinal do hotel (3 de 3)")).toHaveCount(0);
  await expect(page.getByRole("checkbox", { name: "Carregador" })).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("inicio.png"), fullPage: true });
  await page.getByRole("checkbox", { name: "Passaporte" }).click();
  await expect(page.getByText("Nada pendente.")).toBeVisible();

  // Excluir a viagem apaga também o arquivo.
  await page.getByRole("link", { name: "Lisboa" }).first().click();
  await page.getByRole("button", { name: "Excluir viagem" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("além de 1 hospedagem, 1 despesa com as parcelas, 1 documento, 2 tarefas.")).toBeVisible();
  await dialog.getByRole("button", { name: "Excluir" }).click();
  await expect(page.getByText("Para onde vamos?")).toBeVisible();
  expect((await page.request.get(href)).status()).toBe(404);
  expect((await page.request.get(opened.url())).ok()).toBe(false);
});
