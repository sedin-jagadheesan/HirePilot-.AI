import { useEffect, useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Dashboard } from "@/components/hr/Dashboard";
import { api } from "@/services/api";

export default function HrDashboardPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api.analytics.dashboard().then(setData).catch(() => undefined);
  }, []);

  return <MainLayout title="Dashboard">{data ? <Dashboard data={data} /> : <div>Loading dashboard...</div>}</MainLayout>;
}

