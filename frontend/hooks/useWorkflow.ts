import { useEffect, useState } from "react";
import { WorkflowRule, api } from "@/services/api";

export function useWorkflow(interviewId?: string) {
  const [rules, setRules] = useState<WorkflowRule[]>([]);
  const [loading, setLoading] = useState(false);

  async function refresh() {
    if (!interviewId) return;
    setLoading(true);
    try {
      const nextRules = await api.workflows.list(interviewId);
      setRules(nextRules);
    } finally {
      setLoading(false);
    }
  }

  async function createRule(payload: Record<string, unknown>) {
    const rule = await api.workflows.create(payload);
    setRules((current) => [rule, ...current]);
    return rule;
  }

  async function updateRule(ruleId: string, payload: Record<string, unknown>) {
    const rule = await api.workflows.update(ruleId, payload);
    setRules((current) => current.map((item) => (item.id === ruleId ? rule : item)));
    return rule;
  }

  async function deleteRule(ruleId: string) {
    await api.workflows.delete(ruleId);
    setRules((current) => current.filter((item) => item.id !== ruleId));
  }

  useEffect(() => {
    void refresh();
  }, [interviewId]);

  return {
    rules,
    loading,
    refresh,
    createRule,
    updateRule,
    deleteRule
  };
}

