import { Nav } from "@/components/nav";
import { requireUser } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-4xl px-4 pt-6 pb-[calc(6rem+env(safe-area-inset-bottom))] md:ml-56 md:px-8 md:pt-10 md:pb-12 lg:mx-auto lg:pl-64">
        {children}
      </main>
    </>
  );
}
