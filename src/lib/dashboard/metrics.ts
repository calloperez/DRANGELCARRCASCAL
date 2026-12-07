import { CRM_STAGES, PROCEDURES, type DemoData } from "@/lib/demo/data";

const DAY = 86_400_000;

/** Mes calendario en Colombia (UTC-5). */
const ymBogota = (d: Date) => {
  const l = new Date(d.getTime() - 5 * 3_600_000);
  return l.getUTCFullYear() * 12 + l.getUTCMonth();
};

const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

export function computeDashboard(data: DemoData) {
  const { today, patients, appointments, surgeries, followups, budgets, payments } = data;
  const tomorrow = new Date(today.getTime() + DAY);
  const in7 = new Date(today.getTime() + 7 * DAY);
  const in30 = new Date(today.getTime() + 30 * DAY);
  const thisMonth = ymBogota(today);

  const todayAppointments = appointments.filter((a) => a.start >= today && a.start < tomorrow && a.status !== "cancelada");
  const todayConsults = todayAppointments.filter((a) => a.type !== "cirugia");

  const upcomingSurgeries = surgeries.filter((s) => s.date >= today && s.date < in30 && s.status !== "cancelada");

  const pendingFollowups = followups.filter((f) => !f.done && f.due < in7);
  const overdueFollowups = followups.filter((f) => !f.done && f.due < today);
  const flagged = followups.filter((f) => f.flaggedByProfessional && !f.done);
  const inFollowup = new Set(followups.filter((f) => !f.done).map((f) => f.patientId));

  const budgetsSentMonth = budgets.filter((b) => b.status !== "borrador" && ymBogota(b.sentAt) === thisMonth);
  const budgetsAcceptedMonth = budgetsSentMonth.filter((b) => b.status === "aceptado");

  const incomeMonth = payments.filter((p) => ymBogota(p.date) === thisMonth).reduce((s, p) => s + p.amount, 0);
  const paidByBudget = new Map<string, number>();
  payments.forEach((p) => paidByBudget.set(p.budgetId, (paidByBudget.get(p.budgetId) ?? 0) + p.amount));
  const pendingBalance = budgets
    .filter((b) => b.status === "aceptado")
    .reduce((s, b) => s + Math.max(0, b.total - (paidByBudget.get(b.id) ?? 0)), 0);
  const patientsWithBalance = budgets.filter(
    (b) => b.status === "aceptado" && b.total - (paidByBudget.get(b.id) ?? 0) > 0,
  ).length;

  const newPatientsMonth = patients.filter((p) => ymBogota(p.firstVisit) === thisMonth).length;

  // Actividad mensual: últimos 6 meses
  const activity = Array.from({ length: 6 }, (_, k) => {
    const ym = thisMonth - 5 + k;
    return {
      mes: MONTHS[ym % 12],
      Consultas: appointments.filter((a) => a.type !== "cirugia" && a.status === "atendida" && ymBogota(a.start) === ym).length,
      Cirugías: surgeries.filter((s) => s.status === "realizada" && ymBogota(s.date) === ym).length,
      Nuevos: patients.filter((p) => ymBogota(p.firstVisit) === ym).length,
    };
  });

  // Procedimientos más realizados (12 meses)
  const yearAgo = new Date(today.getTime() - 365 * DAY);
  const procCount = new Map<string, number>(PROCEDURES.map((p) => [p, 0]));
  surgeries
    .filter((s) => s.status === "realizada" && s.date >= yearAgo)
    .forEach((s) => s.procedures.forEach((p) => procCount.set(p, (procCount.get(p) ?? 0) + 1)));
  const topProcedures = [...procCount.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  // Evolución de pacientes: embudo por etapa CRM
  const funnel = CRM_STAGES.filter((s) => s.key !== "inactivo").map((s) => ({
    stage: s.label,
    count: patients.filter((p) => p.crmStage === s.key).length,
  }));

  // Comparación justa: mes en curso vs. el mismo tramo del mes anterior
  const dom = (d: Date) => new Date(d.getTime() - 5 * 3_600_000).getUTCDate();
  const todayDom = dom(today);
  const prevSameSpan = <T,>(items: T[], date: (x: T) => Date) =>
    items.filter((x) => ymBogota(date(x)) === thisMonth - 1 && dom(date(x)) <= todayDom);
  const incomePrevSpan = prevSameSpan(payments, (p) => p.date).reduce((s, p) => s + p.amount, 0);
  const newPatientsPrevSpan = prevSameSpan(patients, (p) => p.firstVisit).length;

  const incomeSeries = Array.from({ length: 6 }, (_, k) => {
    const ym = thisMonth - 5 + k;
    return { mes: MONTHS[ym % 12], valor: payments.filter((p) => ymBogota(p.date) === ym).reduce((s, p) => s + p.amount, 0) };
  });

  const in7Surg = surgeries.filter((s) => s.date >= today && s.date < in7 && s.status !== "cancelada").length;
  const now = new Date();
  const nextAppointment = todayAppointments.find((a) => a.start >= now && a.status !== "atendida");

  return {
    kpis: {
      newPatientsPrevSpan,
      incomePrevSpan,
      surgeriesNext7: in7Surg,
      totalPatients: patients.length,
      newPatientsMonth,
      todayConsults: todayConsults.length,
      upcomingSurgeries: upcomingSurgeries.length,
      inFollowup: inFollowup.size,
      pendingFollowups: pendingFollowups.length,
      overdueFollowups: overdueFollowups.length,
      budgetsSent: budgetsSentMonth.length,
      budgetsAccepted: budgetsAcceptedMonth.length,
      incomeMonth,
      pendingBalance,
      patientsWithBalance,
    },
    todayAppointments,
    nextAppointment,
    incomeSeries,
    upcomingSurgeries: upcomingSurgeries.slice(0, 5),
    alerts: { overdue: overdueFollowups, flagged },
    activity,
    topProcedures,
    funnel,
  };
}

export type DashboardModel = ReturnType<typeof computeDashboard>;
