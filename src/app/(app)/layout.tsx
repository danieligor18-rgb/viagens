import { Nav } from "@/components/nav";
import { OfflineSupport } from "@/components/offline";
import { requireUser } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return (
    <>
      <a href="#conteudo" className="btn btn-primary fixed top-2 left-2 z-30 not-focus:sr-only">
        Pular para o conteúdo
      </a>
      <Nav />
      <main id="conteudo" tabIndex={-1} className="outline-none mx-auto max-w-4xl px-4 pt-6 pb-[calc(6rem+env(safe-area-inset-bottom))] md:ml-56 md:px-8 md:pt-10 md:pb-12 lg:mx-auto lg:pl-64">
        <OfflineSupport />
        {children}
      </main>
    </>
  );
}
