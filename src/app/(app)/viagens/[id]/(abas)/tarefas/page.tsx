import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmDelete } from "@/components/confirm-delete";
import { ActionForm, Input, Select, SubmitButton } from "@/components/form";
import { formatDate } from "@/lib/rules/dates";
import { isLate } from "@/lib/rules/tasks";
import { getToday } from "@/lib/supabase/server";
import { addTask, applyChecklist, deleteTask, updateTask } from "../../../../tarefas/actions";
import { listChecklists, listTasks, type Task } from "../../../../tarefas/data";
import { TaskCheck } from "../../../../tarefas/task-check";
import { getTrip } from "../../../data";

export const metadata: Metadata = { title: "Tarefas" };

export default async function TasksPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [, tasks, checklists, today] = await Promise.all([getTrip(id), listTasks(id), listChecklists(), getToday()]);
  const open = tasks.filter((task) => !task.done);
  const done = tasks.filter((task) => task.done);

  return (
    <div className="max-w-2xl space-y-8">
      <ActionForm action={addTask.bind(null, id)} resetOnSuccess className="panel space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
          <Input label="Nova tarefa" name="title" maxLength={200} autoComplete="off" />
          <Input label="Prazo (opcional)" name="due_date" type="date" />
        </div>
        <SubmitButton>Adicionar</SubmitButton>
      </ActionForm>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Pendentes</h2>
        {open.length ? <TaskList tasks={open} today={today} /> : <p className="text-soft">Nada pendente.</p>}
      </section>
      {done.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Concluídas</h2>
          <TaskList tasks={done} today={today} />
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Usar um modelo</h2>
        {checklists.length > 0 && (
          <ActionForm action={applyChecklist.bind(null, id)} className="panel space-y-4 p-5">
            <Select
              label="Modelo"
              name="checklist"
              options={Object.fromEntries(checklists.map((c) => [c.id, `${c.name} (${c.items.length})`]))}
            />
            <SubmitButton plain>Adicionar tarefas do modelo</SubmitButton>
          </ActionForm>
        )}
        <p className="text-soft">
          {!checklists.length && "Crie listas prontas, como a de mala, e use em qualquer viagem. "}
          <Link href="/modelos" className="text-accent underline">
            {checklists.length ? "Editar modelos" : "Criar modelo"}
          </Link>
        </p>
      </section>
    </div>
  );
}

function TaskList({ tasks, today }: { tasks: Task[]; today: string }) {
  return (
    <ul className="panel divide-y divide-line px-5">
      {tasks.map((task) => (
        <li key={task.id} className="py-2">
          <TaskCheck id={task.id} title={task.title} done={task.done}>
            {task.due_date && (
              <p className={!task.done && isLate(task, today) ? "font-medium text-danger" : ""}>
                {!task.done && isLate(task, today) ? "Atrasada, prazo" : "Prazo"} {formatDate(task.due_date)}
              </p>
            )}
          </TaskCheck>
          <details className="pl-8">
            <summary aria-label={`Editar ${task.title}`} className="min-h-11 content-center text-sm text-accent">
              Editar
            </summary>
            <div className="mt-2 mb-3 space-y-4">
              <ActionForm action={updateTask.bind(null, task.id)} className="space-y-4">
                <Input label="Tarefa" name={`title-${task.id}`} defaultValue={task.title} maxLength={200} autoComplete="off" />
                <Input label="Prazo" name={`due_date-${task.id}`} type="date" defaultValue={task.due_date ?? ""} />
                <SubmitButton>Salvar</SubmitButton>
              </ActionForm>
              <ConfirmDelete
                title={`Excluir “${task.title}”?`}
                action={deleteTask.bind(null, task.id)}
                label="Excluir tarefa"
                ariaLabel={`Excluir tarefa ${task.title}`}
              >
                <p>Não é possível desfazer.</p>
              </ConfirmDelete>
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
