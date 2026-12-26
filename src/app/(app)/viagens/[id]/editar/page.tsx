import type { Metadata } from "next";
import { getTrip, listTravelers } from "../../data";
import { TripForm } from "../../trip-form";

export const metadata: Metadata = { title: "Editar viagem" };

export default async function EditTripPage({ params }: PageProps<"/viagens/[id]/editar">) {
  const { id } = await params;
  const [trip, travelers] = await Promise.all([getTrip(id), listTravelers()]);
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold">Editar viagem</h1>
      <TripForm trip={trip} travelers={travelers} />
    </>
  );
}
