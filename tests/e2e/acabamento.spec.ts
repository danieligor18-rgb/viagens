import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { FABI } from "../local-supabase";
import { signIn } from "./helpers";

test.use({ timezoneId: "America/Sao_Paulo" });

const cached = (page: Page, name: string) =>
  page.evaluate(async (cache) => {
    if (!(await caches.has(cache))) return [];
    return (await (await caches.open(cache)).keys()).map((request) => new URL(request.url).pathname);
  }, name);

const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

test("exemplo, exportação, acessibilidade e consulta sem internet", async ({ page, context }, info) => {
  test.setTimeout(60_000);
  await signIn(page, `${info.project.name}-${FABI}`);
  await page.getByRole("button", { name: "Criar viagem de exemplo" }).click();
  await expect(page.getByRole("heading", { name: "Exemplo: Lisboa" })).toBeVisible();
  const trip = new URL(page.url()).pathname;
  const sections = page.getByRole("navigation", { name: "Seções da viagem" });
  await sections.getByRole("link", { name: "Documentos" }).click();
  await page.getByLabel("Arquivo").setInputFiles({ name: "Embarque.png", mimeType: "image/png", buffer: png });
  await page.getByRole("button", { name: "Guardar documento" }).click();
  await expect(page.getByText("Embarque foi guardado.")).toBeVisible();
  const file = (await page.getByRole("link", { name: "Abrir Embarque" }).getAttribute("href"))!;

  // Exportação.
  await page.getByRole("link", { name: "Ajustes" }).click();
  const download = async (name: string) => {
    const [saved] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name }).click()]);
    return { name: saved.suggestedFilename(), text: await readFile(await saved.path(), "utf8") };
  };
  const csv = await download("Baixar despesas (CSV)");
  expect(csv.name).toMatch(/^despesas-\d{4}-\d\d-\d\d\.csv$/);
  expect(csv.text).toContain("Sinal do hotel;Hospedagem;500,00;EUR;6;0;3000,00;0,00;3000,00;1;Cartão de crédito;");
  const json = JSON.parse((await download("Baixar tudo (JSON)")).text);
  expect(json.viagens).toHaveLength(1);
  expect(json.transportes).toHaveLength(2);
  expect(json.parcelas).toHaveLength(4);
  expect(json.documentos[0].name).toBe("Embarque");
  expect(json.despesas.map((e: { exchange_rate: string }) => e.exchange_rate).sort()).toEqual(["1.00000000", "6.00000000"]);
  expect(JSON.stringify(json)).not.toContain("user_id");
  await page.getByRole("button", { name: "Criar viagem de exemplo" }).click();
  await expect(page.getByText("A viagem de exemplo já existe.")).toBeVisible();

  // Acessibilidade, nos modos claro e escuro.
  const paths = [
    "/", "/viagens", "/lancar", "/financeiro", "/configuracoes", "/modelos", "/viajantes", trip,
    ...["roteiro", "reservas", "financeiro", "documentos", "tarefas", "orcamento", "transportes/novo", "despesas/novo"].map(
      (part) => `${trip}/${part}`,
    ),
  ];
  for (const path of paths) {
    await page.goto(path);
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme });
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect.soft(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`), `${path} ${colorScheme}`).toEqual([]);
    }
  }
  await page.emulateMedia({ colorScheme: "light" });

  // Abrir o Início com internet basta para guardar a próxima viagem.
  await page.goto("/");
  await expect.poll(() => cached(page, "arquivos-v1")).toEqual([file]);
  await expect.poll(() => cached(page, "paginas-v1")).toContain(`${trip}/tarefas`);

  await context.setOffline(true);
  await expect(page.getByText(/^Sem internet\. Você vê/)).toBeVisible();
  await page.getByRole("link", { name: "Exemplo: Lisboa" }).first().click();
  await sections.getByRole("link", { name: "Roteiro" }).click();
  await expect(page.getByText("Passeio em Sintra")).toBeVisible();
  await page.screenshot({ path: info.outputPath("offline.png") });
  await sections.getByRole("link", { name: "Reservas" }).click();
  await expect(page.getByRole("button", { name: "Copiar localizador EXEMPL" })).toBeVisible();
  // Como ao abrir o app já em modo avião.
  await page.goto(`${trip}/roteiro`);
  await expect(page.getByText("Passeio em Sintra")).toBeVisible();
  const opened = await page.goto(file);
  expect(opened?.fromServiceWorker()).toBe(true);
  expect(opened?.headers()["content-type"]).toBe("image/png");
  await page.goto("/viajantes");
  await expect(page.getByText("Esta página não está guardada no aparelho.")).toBeVisible();

  // Sair apaga tudo do aparelho.
  await context.setOffline(false);
  await page.goto("/configuracoes");
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/entrar$/);
  await expect.poll(() => cached(page, "paginas-v1")).toEqual([]);
  await expect.poll(() => cached(page, "arquivos-v1")).toEqual([]);
  await context.setOffline(true);
  await page.goto(`${trip}/roteiro`);
  await expect(page.getByText("Esta página não está guardada no aparelho.")).toBeVisible();
});
