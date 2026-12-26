import type { Metadata } from "next";
import { listTravelers } from "../data";
import { TripForm } from "../trip-form";

export const metadata: Metadata = { title: "Nova viagem" };

export default async function NewTripPage() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold">Nova viagem</h1>
      <TripForm travelers={await listTravelers()} />
    </>
  );
}
