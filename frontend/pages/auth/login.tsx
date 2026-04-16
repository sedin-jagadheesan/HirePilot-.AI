import { useState } from "react";
import { useRouter } from "next/router";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/hooks/useAuth";

export default function LoginPage() {
  const router = useRouter();
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState({
    email: "",
    password: "",
    role: "ADMIN" as "ADMIN" | "HR"
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    setLoading(true);
    setError(null);
    try {
      if (mode === "login") {
        await login({ email: form.email, password: form.password });
      } else {
        await register(form);
      }
      await router.push("/hr/dashboard");
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-3xl">HirePilot AI</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Button variant={mode === "login" ? "primary" : "outline"} size="sm" onClick={() => setMode("login")}>
              Sign In
            </Button>
            <Button variant={mode === "register" ? "primary" : "outline"} size="sm" onClick={() => setMode("register")}>
              Create Account
            </Button>
          </div>
          <Input placeholder="work@company.com" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
          <Input type="password" placeholder="Strong password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
          {mode === "register" ? (
            <select
              className="h-11 w-full rounded-2xl border border-border bg-white/80 px-4 text-sm dark:bg-slate-950/50"
              value={form.role}
              onChange={(event) => setForm({ ...form, role: event.target.value as "ADMIN" | "HR" })}
            >
              <option value="ADMIN">Admin</option>
              <option value="HR">HR</option>
            </select>
          ) : null}
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <Button className="w-full" onClick={() => void handleSubmit()} disabled={loading}>
            {loading ? "Working..." : mode === "login" ? "Log In" : "Create Account"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

