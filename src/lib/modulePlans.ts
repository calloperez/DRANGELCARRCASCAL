/** Alcance de cada módulo según la especificación; se muestra hasta que la fase correspondiente esté lista. */
export const MODULE_PLANS: Record<string, string[]> = {
  "/pacientes": [
    "Registro con documento, contacto, contacto de emergencia y fuente de captación",
    "Edad calculada automáticamente desde la fecha de nacimiento",
    "Expediente digital con 10 pestañas",
    "Buscador por nombre, teléfono o documento",
  ],
  "/agenda": [
    "Vistas diaria, semanal y mensual",
    "Primera consulta, seguimiento, prequirúrgica, cirugía, control y consulta virtual",
    "Reprogramar arrastrando, cancelar, confirmar y registrar inasistencias",
    "Bloqueo de horarios y duración por tipo de cita",
    "Recordatorios automáticos; preparado para Google Calendar y WhatsApp Business",
  ],
  "/historias": [
    "Motivo de consulta, enfermedad actual y antecedentes personales, quirúrgicos y familiares",
    "Alergias, medicación habitual, tabaquismo y hábitos",
    "Examen físico, evaluación antropométrica y evaluación específica por procedimiento",
    "Diagnóstico, plan terapéutico, indicaciones y evolución clínica",
    "Versionado con fecha, hora y profesional responsable; exportación a PDF",
  ],
  "/cirugias": [
    "Catálogo de procedimientos preconfigurados y personalizados",
    "Centro quirúrgico, cirujano, equipo médico y evaluación anestésica",
    "Checklist prequirúrgico configurable con progreso",
    "Consentimiento, presupuesto e informe operatorio vinculados",
  ],
  "/fotografias": [
    "Carga desde la cámara del celular o desde la computadora",
    "Clasificación preoperatoria, intraoperatoria y postoperatoria",
    "Comparador antes / después por vista (frontal, perfil, 3/4)",
    "Consentimiento clínico y publicitario por separado",
    "Almacenamiento privado con URLs firmadas de corta duración",
  ],
  "/seguimiento": [
    "Controles generados automáticamente según el protocolo de cada procedimiento",
    "Dolor, edema, equimosis, heridas, cicatrización, signos de infección y complicaciones",
    "Fotografías, conducta médica y próximo control",
    "Alertas por controles vencidos o casos marcados por el profesional",
  ],
  "/presupuestos": [
    "Presupuestos con honorarios, quirófano, anestesia, insumos y prótesis",
    "Descuentos con autorización del cirujano",
    "Anticipos y planes de pago",
    "PDF con la marca del consultorio para enviar al paciente",
  ],
  "/finanzas": [
    "Registro de pagos parciales y comprobantes internos",
    "Saldos pendientes por paciente",
    "Ingresos por mes, procedimiento y paciente",
  ],
  "/documentos": [
    "Consentimientos informados, indicaciones pre y postoperatorias",
    "Órdenes médicas, solicitudes de laboratorio, certificados y recetas",
    "Plantillas editables",
    "Firma electrónica con autenticación y trazabilidad",
  ],
  "/crm": [
    "Embudo con 9 etapas, de nuevo interesado a paciente inactivo",
    "Registro de conversaciones, observaciones y tareas",
    "Preferencias y autorizaciones de comunicación del paciente",
  ],
  "/reportes": [
    "Indicadores de actividad, conversión y finanzas",
    "Filtros por período y procedimiento",
    "Exportación a PDF y Excel",
  ],
  "/configuracion": [
    "Usuarios e invitaciones por rol: cirujano, asistente, secretaria, contabilidad",
    "Tiempo de cierre por inactividad y autenticación en dos pasos",
    "Catálogos: procedimientos, tipos de cita, centros quirúrgicos, protocolos de control",
    "Datos del consultorio y plantillas con la marca",
  ],
};
