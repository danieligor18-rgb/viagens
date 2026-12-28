import { ANA, BIA, CLARA, DAVI, EVA, FABI, localSupabase, resetUsers } from "../local-supabase";

export default async function setup() {
  const projects = ["celular", "computador"];
  await resetUsers(localSupabase(), projects.flatMap((p) => [`${p}-${ANA}`, `${p}-${BIA}`, `${p}-${CLARA}`, `${p}-${DAVI}`, `${p}-${EVA}`, `${p}-${FABI}`]));
}
