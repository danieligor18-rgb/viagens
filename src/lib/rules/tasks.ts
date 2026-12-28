import { z } from "zod";
import { isValidDate } from "./dates";
import { normalize } from "./text";

export const taskSchema = z.object({
  title: z.string().trim().min(1, "Escreva a tarefa.").max(200, "Use até 200 caracteres."),
  due_date: z
    .string()
    .refine((value) => !value || isValidDate(value), "Data inválida.")
    .transform((value) => value || null),
});

export const checklistSchema = z.object({
  name: z.string().trim().min(1, "Dê um nome ao modelo.").max(100, "Use até 100 caracteres."),
  items: z
    .string()
    .transform((text) => newTitles(text.split("\n"), []))
    .pipe(
      z
        .array(z.string().max(200, "Cada item pode ter até 200 caracteres."))
        .min(1, "Escreva ao menos um item.")
        .max(100, "Use até 100 itens."),
    ),
});

/** Itens que ainda não existem na lista, sem vazios nem repetidos. */
export function newTitles(items: string[], existing: string[]): string[] {
  const seen = new Set(existing.map((title) => normalize(title.trim())));
  return items
    .map((item) => item.trim())
    .filter((item) => {
      const key = normalize(item);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

type Task = { title: string; due_date: string | null };

/** Prazo mais próximo primeiro; sem prazo no fim. */
export const byDue = (a: Task, b: Task) =>
  (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999") || a.title.localeCompare(b.title, "pt-BR");

export const isLate = (task: { due_date: string | null }, today: string) =>
  task.due_date !== null && task.due_date < today;
