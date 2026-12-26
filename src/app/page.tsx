import { redirect } from "next/navigation";

// A tela de início chega na Fase 4.
export default function Home() {
  redirect("/viagens");
}
