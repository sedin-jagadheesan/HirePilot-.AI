import { ReactNode, useEffect } from "react";
import { useRouter } from "next/router";
import { Sidebar } from "./Sidebar";
import { Navbar } from "./Navbar";
import { useAuth } from "@/hooks/useAuth";

export function MainLayout({ title, children }: { title: string; children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/auth/login").catch(() => undefined);
    }
  }, [loading, router, user]);

  if (!user) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Loading workspace...</div>;
  }

  return (
    <div className="min-h-screen p-4 lg:p-6">
      <div className="mx-auto flex max-w-[1600px] gap-6">
        <Sidebar />
        <main className="flex-1 space-y-6">
          <Navbar title={title} />
          {children}
        </main>
      </div>
    </div>
  );
}
