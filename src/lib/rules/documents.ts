import { z } from "zod";
import { bookingRefSchema } from "./booking-ref";

export const BUCKET = "documentos";
export const MAX_FILE_BYTES = 10 * 1024 * 1024;

/** Tipos aceitos e a extensão gravada. A lista também está no bucket e na tabela. */
export const FILE_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Explica por que o arquivo não serve, ou retorna null se estiver tudo certo. */
export function fileProblem(file: { size: number; type: string } | null): string | null {
  if (!file || file.size === 0) return "Escolha um arquivo.";
  if (!Object.hasOwn(FILE_TYPES, file.type)) return "Use um PDF ou uma imagem JPG, PNG ou WebP.";
  if (file.size > MAX_FILE_BYTES) return "O arquivo passa de 10 MB.";
  return null;
}

/** "Cartão de embarque.pdf" → "Cartão de embarque" */
export const nameFromFile = (file: string) => file.replace(/\.[^.]+$/, "").trim().slice(0, 200) || "Documento";

/** 1536000 → "1,5 MB" */
export function formatSize(bytes: number): string {
  const [value, unit] = bytes >= 1024 * 1024 ? [bytes / 1024 / 1024, "MB"] : [Math.max(1, bytes / 1024), "KB"];
  return `${value.toLocaleString("pt-BR", { maximumFractionDigits: unit === "MB" ? 1 : 0 })} ${unit}`;
}

export const documentSchema = z.object({
  name: z.string().trim().min(1, "Dê um nome ao documento.").max(200, "Use até 200 caracteres."),
  booking: bookingRefSchema,
});
