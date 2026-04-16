import Link from "next/link";
import { useRouter } from "next/router";
import { BarChart3, BriefcaseBusiness, Home, Mail, RadioTower, Settings2, Users, Workflow } from "lucide-react";
import { cn } from "@/lib/cn";

const navItems = [
  { label: "Dashboard", href: "/hr/dashboard", icon: Home },
  { label: "Interviews", href: "/hr/interviews", icon: BriefcaseBusiness },
  { label: "Candidates", href: "/hr/candidates", icon: Users },
  { label: "Results", href: "/hr/results", icon: Mail },
  { label: "Analytics", href: "/hr/analytics", icon: BarChart3 },
  { label: "Live Monitor", href: "/hr/monitor", icon: RadioTower },
  { label: "Workflows", href: "/hr/workflows", icon: Workflow },
  { label: "Settings", href: "/hr/interviews", icon: Settings2 }
];

export function Sidebar() {
  const router = useRouter();

  return (
    <aside className="hidden w-72 flex-col rounded-[2rem] border border-white/30 bg-slate-950 px-5 py-6 text-white shadow-2xl lg:flex">
      <div className="mb-8 px-2">
        <p className="text-sm uppercase tracking-[0.24em] text-sky-200/80">HirePilot AI</p>
        <h1 className="mt-2 text-2xl font-extrabold">Enterprise Hiring OS</h1>
      </div>
      <nav className="space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = router.pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition",
                active ? "bg-white text-slate-950" : "text-slate-300 hover:bg-white/10 hover:text-white"
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto rounded-[1.5rem] bg-white/10 p-4 text-sm text-slate-300">
        Privacy-first proctoring keeps all video analysis on-device. Only numeric metrics leave the browser.
      </div>
    </aside>
  );
}

