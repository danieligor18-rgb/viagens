/*
 * Consulta sem internet. Guarda no aparelho as páginas das viagens abertas e seus documentos.
 * Sempre tenta a internet primeiro; a cópia só aparece quando ela falha ou demora.
 * Tudo o que é pessoal é apagado ao sair da conta (mensagem "limpar").
 */
const STATIC = "estaticos-v1";
const PAGES = "paginas-v1";
const FILES = "arquivos-v1";
const OFFLINE = "/offline.html";
const MAX_STATIC = 400;
const SLOW_MS = 4000;

const TRIP = /^\/viagens\/([0-9a-f-]{36})(?:\/(?:roteiro|reservas|financeiro|documentos|tarefas))?$/;
const DOCUMENT = /^\/documentos\/[0-9a-f-]{36}$/;
const keepsPage = (path) => ["/", "/viagens", "/financeiro"].includes(path) || TRIP.test(path);
const isStatic = (path) => path.startsWith("/_next/static/") || path.startsWith("/icones/");

/** Muda ao sair da conta, para descartar o que ainda estava sendo baixado. */
let session = 0;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC)
      .then((cache) => cache.add(new Request(OFFLINE, { cache: "reload" })))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => ![STATIC, PAGES, FILES].includes(name)).map((name) => caches.delete(name)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (isStatic(url.pathname)) event.respondWith(fromStatic(request));
  else if (request.mode === "navigate") event.respondWith(navigate(event, url.pathname));
});

self.addEventListener("message", (event) => {
  const { type, ...data } = event.data ?? {};
  if (type === "guardar") event.waitUntil(save(data));
  if (type === "limpar") event.waitUntil(clear());
});

async function clear() {
  session++;
  await Promise.all([caches.delete(PAGES), caches.delete(FILES)]);
}

async function fromStatic(request) {
  const cache = await caches.open(STATIC);
  const saved = await cache.match(request.url);
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok) await cache.put(request.url, response.clone());
  return response;
}

async function navigate(event, path) {
  const saved = await savedCopy(path);
  const online = fetch(event.request).then((response) => {
    if (keepsPage(path) && response.ok && !response.redirected) event.waitUntil(savePage(path, response.clone(), session));
    return response;
  });
  try {
    if (!saved) return await online;
    const slow = new Promise((resolve) => setTimeout(resolve, SLOW_MS));
    const response = await Promise.race([online, slow]);
    online.catch(() => {});
    return response ?? saved;
  } catch {
    return saved ?? (await caches.match(OFFLINE)) ?? Response.error();
  }
}

async function savedCopy(path) {
  if (keepsPage(path)) return (await caches.open(PAGES)).match(path);
  if (DOCUMENT.test(path)) return (await caches.open(FILES)).match(path, { ignoreSearch: true });
}

/** Guarda a página e os arquivos de programa e estilo que ela usa. */
async function savePage(path, response, current) {
  const html = await response.text();
  const assets = await caches.open(STATIC);
  const urls = new Set(html.match(/\/_next\/static\/[\w\-./~%()[\]@]+\.(?:js|css|woff2)/g) ?? []);
  await Promise.all(
    [...urls].map(async (url) => {
      if (!(await assets.match(url))) await assets.add(url).catch(() => {});
    }),
  );
  if (current !== session) return;
  const pages = await caches.open(PAGES);
  await pages.put(path, new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } }));
}

/**
 * Atualiza as cópias. `pages` são caminhos; `trips`, quando vem, são todas as viagens que existem;
 * `trip` e `documents` são a viagem aberta e os documentos dela.
 */
async function save({ pages = [], trips, trip, documents }) {
  const current = session;
  try {
    await prune(trips, trip, documents);
    for (const path of pages) {
      const response = await fetch(path, { cache: "no-store" });
      if (response.ok && !response.redirected) await savePage(path, response, current);
    }
    for (const id of documents ?? []) await saveDocument(trip, id, current);
    const assets = await caches.open(STATIC);
    const old = (await assets.keys()).filter((request) => !request.url.endsWith(OFFLINE)).slice(0, -MAX_STATIC);
    await Promise.all(old.map((request) => assets.delete(request)));
  } catch {
    // Sem internet ou sem espaço: ficam as cópias que já existiam.
  }
}

async function saveDocument(trip, id, current) {
  const files = await caches.open(FILES);
  // O arquivo de um documento nunca muda, então basta baixar uma vez.
  if (await files.match(`/documentos/${id}`, { ignoreSearch: true })) return;
  const response = await fetch(`/documentos/${id}`);
  const type = response.headers.get("Content-Type") ?? "";
  if (!response.ok || !/^(application\/pdf|image\/)/.test(type)) return;
  const body = await response.blob();
  if (current !== session) return;
  await files.put(`/documentos/${id}?viagem=${trip}`, new Response(body, { headers: { "Content-Type": type } }));
}

/** Apaga cópias de viagens e documentos que não existem mais. */
async function prune(trips, trip, documents) {
  const files = await caches.open(FILES);
  for (const request of await files.keys()) {
    const url = new URL(request.url);
    const owner = url.searchParams.get("viagem");
    const gone =
      (trips && !trips.includes(owner)) ||
      (documents && owner === trip && !documents.includes(url.pathname.split("/").pop()));
    if (gone) await files.delete(request);
  }
  if (!trips) return;
  const pages = await caches.open(PAGES);
  for (const request of await pages.keys()) {
    const id = TRIP.exec(new URL(request.url).pathname)?.[1];
    if (id && !trips.includes(id)) await pages.delete(request);
  }
}
