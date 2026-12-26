/** Resposta de uma ação de formulário. Vazia quando deu tudo certo. */
export type FormState = {
  error?: string;
  fields?: Record<string, string>;
  ok?: string;
};

export const SAVE_ERROR = "Não foi possível salvar. Confira a conexão e tente de novo.";

export function fieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const fields: Record<string, string> = {};
  for (const { path, message } of issues) fields[String(path[0])] ??= message;
  return fields;
}

export const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};
