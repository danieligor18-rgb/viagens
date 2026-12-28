"use client";

import { useEffect, useSyncExternalStore } from "react";

const supported = () => "serviceWorker" in navigator;

async function send(message: object) {
  if (!supported()) return;
  const registration = await navigator.serviceWorker.ready;
  registration.active?.postMessage(message);
}

/** Liga a consulta sem internet e avisa quando a conexão cai. */
export function OfflineSupport() {
  useEffect(() => {
    // Em desenvolvimento, cópias guardadas atrapalhariam.
    if (process.env.NODE_ENV !== "production" || !supported()) return;
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {});
  }, []);
  const online = useSyncExternalStore(
    (notify) => {
      window.addEventListener("online", notify);
      window.addEventListener("offline", notify);
      return () => {
        window.removeEventListener("online", notify);
        window.removeEventListener("offline", notify);
      };
    },
    () => navigator.onLine,
    () => true,
  );
  return (
    <div role="status">
      {!online && (
        <p className="mb-4 rounded-lg bg-warm-wash px-4 py-3 text-warm">
          Sem internet. Você vê a última versão guardada e não é possível salvar mudanças.
        </p>
      )}
    </div>
  );
}

const TABS = ["", "/roteiro", "/reservas", "/financeiro", "/documentos", "/tarefas"];

/**
 * Guarda no aparelho o Início, a lista e uma viagem com seus documentos.
 * `stamp` muda sempre que o servidor desenha a página de novo, ou seja, depois de cada gravação.
 */
export function KeepOffline({
  trip,
  documents,
  trips,
  stamp,
}: {
  trip?: string;
  documents?: string[];
  trips?: string[];
  stamp: string;
}) {
  const data = JSON.stringify({ trip, documents, trips });
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    const timer = setTimeout(() => {
      const parsed = JSON.parse(data) as { trip?: string };
      const pages = ["/", "/viagens", ...(parsed.trip ? TABS.map((tab) => `/viagens/${parsed.trip}${tab}`) : [])];
      send({ type: "guardar", pages, ...parsed });
    }, 1500);
    return () => clearTimeout(timer);
  }, [data, stamp]);
  return null;
}

/** Na tela de entrada: apaga do aparelho tudo o que era da conta anterior. */
export function ClearOffline() {
  useEffect(() => {
    if (!supported()) return;
    navigator.serviceWorker.getRegistration().then((found) => found && send({ type: "limpar" }));
  }, []);
  return null;
}
