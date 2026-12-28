import type { Metadata } from "next";
import { ConfirmDelete } from "@/components/confirm-delete";
import { ActionForm, Input, SubmitButton, Textarea } from "@/components/form";
import { plural } from "@/lib/rules/text";
import { deleteChecklist, saveChecklist } from "../tarefas/actions";
import { listChecklists } from "../tarefas/data";

export const metadata: Metadata = { title: "Modelos de checklist" };

export default async function ChecklistsPage() {
  const checklists = await listChecklists();
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Modelos de checklist</h1>
        <p className="mt-1 text-soft">Listas prontas para usar na aba Tarefas de qualquer viagem.</p>
      </div>
      {checklists.length > 0 && (
        <ul className="panel divide-y divide-line px-5">
          {checklists.map(({ id, name, items }) => (
            <li key={id} className="py-4">
              <details>
                <summary className="min-h-11">
                  <span className="font-medium wrap-anywhere">{name}</span>
                  <span className="block text-sm text-soft">{plural(items.length, "item", "itens")}</span>
                </summary>
                <div className="mt-3 space-y-4">
                  <ActionForm action={saveChecklist.bind(null, id)} className="space-y-4">
                    <Input label="Nome" name={`name-${id}`} defaultValue={name} maxLength={100} autoComplete="off" />
                    <Textarea label="Itens" name={`items-${id}`} defaultValue={items.join("\n")} rows={8} hint="Um por linha" />
                    <SubmitButton>Salvar modelo</SubmitButton>
                  </ActionForm>
                  <ConfirmDelete
                    title={`Excluir “${name}”?`}
                    action={deleteChecklist.bind(null, id)}
                    label="Excluir modelo"
                    ariaLabel={`Excluir modelo ${name}`}
                  >
                    <p>O modelo e seus itens serão apagados. As tarefas já criadas nas viagens continuam lá.</p>
                  </ConfirmDelete>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Novo modelo</h2>
        <ActionForm action={saveChecklist.bind(null, null)} resetOnSuccess className="panel space-y-4 p-5">
          <Input label="Nome" name="name" maxLength={100} autoComplete="off" placeholder="Mala de praia" />
          <Textarea label="Itens" name="items" rows={6} hint="Um por linha" placeholder={"Passaporte\nCarregador\nProtetor solar"} />
          <SubmitButton>Criar modelo</SubmitButton>
        </ActionForm>
      </section>
    </div>
  );
}
