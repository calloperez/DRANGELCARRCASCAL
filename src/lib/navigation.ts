import {
  LayoutDashboard,
  Users,
  CalendarDays,
  FileHeart,
  Scissors,
  Camera,
  HeartPulse,
  FileSpreadsheet,
  Wallet,
  FolderOpen,
  Contact,
  BarChart3,
  Settings,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Fase del plan en que el módulo queda operativo */
  phase: number;
  description: string;
  /** Acceso rápido en la barra inferior del celular */
  mobile?: boolean;
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, phase: 1, description: "Resumen del consultorio", mobile: true },
  { href: "/pacientes", label: "Pacientes", icon: Users, phase: 3, description: "Registro y expediente digital", mobile: true },
  { href: "/agenda", label: "Agenda", icon: CalendarDays, phase: 4, description: "Consultas, cirugías y controles", mobile: true },
  { href: "/historias", label: "Historias clínicas", icon: FileHeart, phase: 3, description: "Historia clínica versionada" },
  { href: "/cirugias", label: "Cirugías", icon: Scissors, phase: 4, description: "Programación y checklist prequirúrgico" },
  { href: "/fotografias", label: "Fotografías", icon: Camera, phase: 5, description: "Galerías y comparativas antes / después", mobile: true },
  { href: "/seguimiento", label: "Seguimiento postoperatorio", icon: HeartPulse, phase: 5, description: "Controles programados y alertas" },
  { href: "/presupuestos", label: "Presupuestos", icon: FileSpreadsheet, phase: 6, description: "Cotizaciones y planes de pago" },
  { href: "/finanzas", label: "Finanzas", icon: Wallet, phase: 6, description: "Pagos, saldos e ingresos" },
  { href: "/documentos", label: "Documentos", icon: FolderOpen, phase: 7, description: "Consentimientos, órdenes y plantillas" },
  { href: "/crm", label: "CRM", icon: Contact, phase: 7, description: "Interesados y oportunidades" },
  { href: "/reportes", label: "Reportes", icon: BarChart3, phase: 7, description: "Indicadores exportables" },
  { href: "/configuracion", label: "Configuración", icon: Settings, phase: 2, description: "Usuarios, roles y catálogos" },
];

export function findNavItem(pathname: string) {
  return NAV_ITEMS.find((i) => pathname === i.href || pathname.startsWith(i.href + "/"));
}
