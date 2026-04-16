import { useEffect } from "react";
import { useRouter } from "next/router";
import { useAuth } from "@/hooks/useAuth";

export default function HomePage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    const target = user ? "/hr/dashboard" : "/auth/login";
    router.replace(target).catch(() => undefined);
  }, [loading, router, user]);

  return null;
}
