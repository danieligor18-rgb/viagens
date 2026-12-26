import type { Metadata } from "next";
import { ConfirmDelete } from "@/components/confirm-delete";
import { ActionForm, Input, SubmitButton } from "@/components/form";
import { listTravelers } from "../viagens/data";
import { deleteTraveler, saveTraveler } from "./actions";

export const metadata: Metadata = { title: "Viajantes" };

export default async function TravelersPage() {
  const travelers = await listTravelers();
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Viajantes</h1>
        <p className="mt-1 text-soft">Quem viaja com você. Escolha os participantes ao editar cada viagem.</p>
      </div>

      <ActionForm action={saveTraveler.bind(null, null)} resetOnSuccess className="panel space-y-4 p-5">
        <Input label="Novo viajante" name="name" maxLength={100} autoComplete="off" placeholder="Nome" />
        <SubmitButton>Adicionar</SubmitButton>
      </ActionForm>

      {travelers.length > 0 && (
        <ul className="panel divide-y divide-line px-5">
          {travelers.map((traveler) => {
            const trips = traveler.trips.map((t) => t.name).join(", ");
            return (
              <li key={traveler.id} className="py-4">
                <details>
                  <summary className="min-h-11">
                    <span className="font-medium wrap-anywhere">{traveler.name}</span>
                    <span className="block text-sm text-soft wrap-anywhere">{trips || "Sem viagens"}</span>
                  </summary>
                  <div className="mt-3 space-y-4">
                    <ActionForm action={saveTraveler.bind(null, traveler.id)} className="space-y-3">
                      <Input
                        label="Nome"
                        name={`name-${traveler.id}`}
                        defaultValue={traveler.name}
                        maxLength={100}
                        autoComplete="off"
                      />
                      <SubmitButton>Salvar nome</SubmitButton>
                    </ActionForm>
                    <ConfirmDelete
                      title={`Excluir ${traveler.name}?`}
                      action={deleteTraveler.bind(null, traveler.id)}
                      ariaLabel={`Excluir ${traveler.name}`}
                    >
                      <p>
                        {trips
                          ? `O nome sairá da lista de viajantes de: ${trips}. As viagens continuam salvas.`
                          : "Este viajante não participa de nenhuma viagem."}
                      </p>
                    </ConfirmDelete>
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
