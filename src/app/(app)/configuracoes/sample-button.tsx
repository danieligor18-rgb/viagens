import { ActionForm, SubmitButton } from "@/components/form";
import { createSample } from "./actions";

export function SampleButton() {
  return (
    <ActionForm action={createSample} className="mt-3 space-y-3">
      <SubmitButton plain>Criar viagem de exemplo</SubmitButton>
    </ActionForm>
  );
}
