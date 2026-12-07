import type { DemoData } from "./data";

export function patientNames(data: DemoData) {
  const m = new Map(data.patients.map((p) => [p.id, `${p.firstName} ${p.lastName}`]));
  return (id: string) => m.get(id) ?? "—";
}

export function paidByBudget(data: DemoData) {
  const m = new Map<string, number>();
  data.payments.forEach((p) => m.set(p.budgetId, (m.get(p.budgetId) ?? 0) + p.amount));
  return m;
}
