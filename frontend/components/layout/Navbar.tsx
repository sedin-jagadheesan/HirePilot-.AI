import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/Button";

export function Navbar({ title }: { title: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const { user, logout } = useAuth();

  return (
    <header className="flex items-center justify-between gap-4 rounded-[1.5rem] border border-white/40 bg-white/70 px-5 py-4 shadow-card dark:bg-slate-900/70">
      <div>
        <h2 className="text-2xl font-bold">{title}</h2>
        <p className="text-sm text-muted-foreground">Orchestrate interviews, invite candidates, and monitor outcomes in real time.</p>
      </div>
      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
          {resolvedTheme === "dark" ? <Sun className="mr-2 h-4 w-4" /> : <Moon className="mr-2 h-4 w-4" />}
          {resolvedTheme === "dark" ? "Light" : "Dark"}
        </Button>
        <div className="hidden rounded-full border border-border bg-background px-4 py-2 text-sm md:block">
          {user?.email}
        </div>
        <Button variant="ghost" size="sm" onClick={logout}>
          Log Out
        </Button>
      </div>
    </header>
  );
}

