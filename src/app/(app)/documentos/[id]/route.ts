import { NextResponse } from "next/server";
import { z } from "zod";
import { BUCKET } from "@/lib/rules/documents";
import { requireUser } from "@/lib/supabase/server";

/** Abre o arquivo por um link temporário, criado na hora e só para quem é dono. */
export async function GET(_: Request, { params }: RouteContext<"/documentos/[id]">) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const plain = (message: string, status: number) =>
    new NextResponse(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  if (!z.uuid().safeParse(id).success) return plain("Documento não encontrado.", 404);
  const { data, error } = await supabase.from("documents").select("path").eq("id", id).maybeSingle();
  if (error) return plain("Não foi possível abrir o documento. Tente de novo.", 502);
  if (!data) return plain("Documento não encontrado.", 404);
  const signed = await supabase.storage.from(BUCKET).createSignedUrl(data.path, 5 * 60);
  if (signed.error) return plain("Não foi possível abrir o arquivo. Tente de novo.", 502);
  return NextResponse.redirect(signed.data.signedUrl, { headers: { "Cache-Control": "private, no-store" } });
}
