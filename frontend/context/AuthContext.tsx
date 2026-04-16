import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/router";
import { HrUser, api } from "@/services/api";

type AuthContextValue = {
  user: HrUser | null;
  token: string | null;
  loading: boolean;
  login: (payload: { email: string; password: string }) => Promise<void>;
  register: (payload: { email: string; password: string; role?: "ADMIN" | "HR" }) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<HrUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedToken = typeof window !== "undefined" ? window.localStorage.getItem("hirepilot_token") : null;
    if (!storedToken) {
      setLoading(false);
      return;
    }

    setToken(storedToken);
    api.auth
      .me()
      .then((resolvedUser) => {
        setUser(resolvedUser);
      })
      .catch(() => {
        window.localStorage.removeItem("hirepilot_token");
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      loading,
      async login(payload) {
        const result = await api.auth.login(payload);
        window.localStorage.setItem("hirepilot_token", result.token);
        setToken(result.token);
        setUser(result.user);
      },
      async register(payload) {
        const result = await api.auth.register(payload);
        window.localStorage.setItem("hirepilot_token", result.token);
        setToken(result.token);
        setUser(result.user);
      },
      logout() {
        window.localStorage.removeItem("hirepilot_token");
        setToken(null);
        setUser(null);
        router.push("/auth/login").catch(() => undefined);
      },
      async refresh() {
        const resolvedUser = await api.auth.me();
        setUser(resolvedUser);
      }
    }),
    [loading, router, token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuthContext must be used inside AuthProvider.");
  }
  return context;
}
