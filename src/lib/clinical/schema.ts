/**
 * Historia clínica de cirugía plástica.
 * Las secciones y campos se definen como datos: el formulario, la vista de
 * versiones firmadas y la impresión se generan desde esta misma definición.
 */
export type Values = Record<string, string | string[] | undefined>;

export type FieldDef =
  | { key: string; label: string; type: "text" | "date"; placeholder?: string; wide?: boolean; hint?: string }
  | { key: string; label: string; type: "textarea"; placeholder?: string; rows?: number; hint?: string }
  | { key: string; label: string; type: "number"; unit?: string; step?: string; min?: number; max?: number }
  | { key: string; label: string; type: "select"; options: string[]; wide?: boolean }
  | { key: string; label: string; type: "checks"; options: string[] }
  | { key: string; label: string; type: "yesno"; detail?: string }
  | { key: string; label: string; type: "computed"; compute: (v: Values, ctx: Ctx) => string };

export type Ctx = { age: number; sex?: "F" | "M" };

export type SectionDef = {
  key: string;
  title: string;
  description?: string;
  when?: (v: Values, ctx: Ctx) => boolean;
  fields: FieldDef[];
};

export const PROCEDURE_OPTIONS = [
  "Rinoplastia",
  "Blefaroplastia superior",
  "Blefaroplastia inferior",
  "Lifting facial / cervical",
  "Otoplastia",
  "Mamoplastia de aumento",
  "Mamoplastia reductora",
  "Mastopexia",
  "Mastopexia con implantes",
  "Retiro / cambio de implantes",
  "Abdominoplastia",
  "Liposucción",
  "Lipoescultura / transferencia grasa",
  "Gluteoplastia",
  "Braquioplastia",
  "Ginecomastia",
  "Cirugía reconstructiva",
];

const num = (v: Values, k: string) => {
  const n = parseFloat(String(v[k] ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
};
const has = (v: Values, k: string, opt: string) => Array.isArray(v[k]) && (v[k] as string[]).includes(opt);
const anyProc = (v: Values, names: string[]) => {
  const p = [...((v.interest as string[]) ?? []), ...((v.plannedProcedures as string[]) ?? [])];
  return p.some((x) => names.some((n) => x.includes(n)));
};

export function bmi(v: Values) {
  const w = num(v, "weight");
  const h = num(v, "height");
  if (!w || !h) return null;
  return w / (h / 100) ** 2;
}

export function bmiLabel(b: number) {
  if (b < 18.5) return "bajo peso";
  if (b < 25) return "normal";
  if (b < 30) return "sobrepeso";
  if (b < 35) return "obesidad grado I";
  if (b < 40) return "obesidad grado II";
  return "obesidad grado III";
}

/**
 * Puntaje de Caprini (riesgo tromboembólico), versión abreviada con los
 * factores que se documentan en esta historia. Orientativo: la decisión de
 * tromboprofilaxis es siempre del cirujano.
 */
export function caprini(v: Values, ctx: Ctx) {
  let s = 0;
  const why: string[] = [];
  const add = (n: number, label: string) => {
    s += n;
    why.push(`${label} (+${n})`);
  };
  if (ctx.age >= 75) add(3, "edad ≥ 75");
  else if (ctx.age >= 61) add(2, "edad 61–74");
  else if (ctx.age >= 41) add(1, "edad 41–60");
  const b = bmi(v);
  if (b && b > 25) add(1, "IMC > 25");
  const dur = String(v.surgeryDuration ?? "");
  if (dur.startsWith("Más de 45")) add(2, "cirugía mayor > 45 min");
  else if (dur.startsWith("Menos de 45")) add(1, "cirugía menor");
  if (has(v, "medsRisk", "Anticonceptivos orales o terapia hormonal")) add(1, "anticonceptivos / terapia hormonal");
  if (has(v, "pathologic", "Várices")) add(1, "várices");
  if (has(v, "pathologic", "Trombosis venosa o embolia pulmonar previa")) add(3, "TVP/TEP previo");
  if (has(v, "family", "Trombosis en familiares")) add(3, "antecedente familiar de trombosis");
  if (has(v, "pathologic", "Cáncer (actual o previo)")) add(2, "cáncer");
  if (has(v, "vteExtra", "Trombofilia conocida")) add(3, "trombofilia");
  if (has(v, "vteExtra", "Embarazo o posparto (< 1 mes)")) add(1, "embarazo / posparto");
  if (has(v, "vteExtra", "Edema de miembros inferiores")) add(1, "edema de miembros inferiores");
  if (has(v, "vteExtra", "Reposo en cama previsto > 72 horas")) add(2, "reposo > 72 h");
  if (has(v, "vteExtra", "Cirugías combinadas en el mismo tiempo")) add(1, "procedimientos combinados");
  const level = s <= 2 ? "bajo" : s <= 4 ? "moderado" : s <= 6 ? "alto" : s <= 8 ? "muy alto" : "extremadamente alto";
  return { score: s, level, why };
}

export const SECTIONS: SectionDef[] = [
  {
    key: "consulta",
    title: "Motivo de consulta",
    fields: [
      { key: "visitDate", label: "Fecha de la valoración", type: "date" },
      { key: "reason", label: "Motivo de consulta (en palabras del paciente)", type: "textarea", rows: 2 },
      { key: "currentIllness", label: "Enfermedad actual", type: "textarea", rows: 4, hint: "Evolución, tiempo, tratamientos previos, impacto funcional" },
      { key: "interest", label: "Procedimientos de interés", type: "checks", options: PROCEDURE_OPTIONS },
      { key: "expectations", label: "Expectativas del paciente", type: "textarea", rows: 2 },
    ],
  },
  {
    key: "antecedentes",
    title: "Antecedentes personales",
    fields: [
      {
        key: "pathologic",
        label: "Patológicos",
        type: "checks",
        options: [
          "Hipertensión arterial",
          "Diabetes mellitus",
          "Hipotiroidismo / hipertiroidismo",
          "Asma / EPOC",
          "Cardiopatía",
          "Arritmias",
          "Enfermedad renal",
          "Enfermedad hepática",
          "Trastornos de coagulación",
          "Trombosis venosa o embolia pulmonar previa",
          "Várices",
          "Anemia",
          "Cáncer (actual o previo)",
          "Ansiedad / depresión",
          "Trastorno dismórfico corporal (sospecha)",
          "Enfermedad autoinmune",
          "Apnea del sueño",
        ],
      },
      { key: "pathologicOther", label: "Otros patológicos / detalles", type: "textarea", rows: 2 },
      { key: "surgical", label: "Quirúrgicos (procedimiento y año)", type: "textarea", rows: 3 },
      { key: "aestheticPrev", label: "Cirugías o procedimientos estéticos previos (incluye biopolímeros, rellenos, toxina)", type: "textarea", rows: 2 },
      { key: "anesthesiaProblems", label: "Complicaciones anestésicas previas", type: "yesno", detail: "¿Cuál?" },
      { key: "transfusions", label: "Transfusiones", type: "yesno", detail: "Fecha y motivo" },
      { key: "trauma", label: "Traumáticos", type: "text", wide: true },
      { key: "keloids", label: "Tendencia a cicatriz hipertrófica o queloide", type: "yesno", detail: "Localización" },
    ],
  },
  {
    key: "alergias",
    title: "Alergias y medicamentos",
    fields: [
      { key: "allergies", label: "Alergias (medicamentos, látex, alimentos, adhesivos)", type: "text", placeholder: "Escriba «Niega» si no tiene", wide: true },
      { key: "medications", label: "Medicación habitual (nombre, dosis, frecuencia)", type: "textarea", rows: 3 },
      {
        key: "medsRisk",
        label: "Medicamentos y suplementos de riesgo quirúrgico",
        type: "checks",
        options: [
          "Ácido acetilsalicílico",
          "Antiinflamatorios (AINE)",
          "Anticoagulantes / antiagregantes",
          "Anticonceptivos orales o terapia hormonal",
          "Isotretinoína (último año)",
          "Vitamina E, omega 3, ginkgo, ajo",
          "Agonistas GLP-1 (semaglutida, tirzepatida)",
          "Antidepresivos / ansiolíticos",
          "Corticoides",
        ],
      },
    ],
  },
  {
    key: "gineco",
    title: "Antecedentes gineco-obstétricos",
    when: (_v, c) => c.sex !== "M",
    fields: [
      { key: "gpca", label: "Fórmula obstétrica (G P C A V)", type: "text", placeholder: "G2 P1 C1 A0 V2" },
      { key: "lmp", label: "Fecha de última menstruación", type: "date" },
      { key: "contraception", label: "Planificación", type: "select", options: ["No planifica", "Anticonceptivos orales", "Inyectable", "Implante subdérmico", "DIU", "Pomeroy / ligadura", "Otro"] },
      { key: "breastfeeding", label: "Lactancia actual o en los últimos 6 meses", type: "yesno" },
      { key: "futurePregnancy", label: "Desea embarazo en el futuro", type: "select", options: ["No", "Sí", "No sabe"] },
      { key: "breastImaging", label: "Última mamografía / ecografía mamaria (fecha y resultado)", type: "text", wide: true },
    ],
  },
  {
    key: "habitos",
    title: "Hábitos",
    fields: [
      { key: "smoking", label: "Tabaquismo", type: "select", options: ["Nunca", "Exfumador(a) (> 6 meses)", "Exfumador(a) reciente (< 6 meses)", "Fumador(a) actual", "Vapeo / cigarrillo electrónico"] },
      { key: "packYears", label: "Paquetes-año", type: "number", step: "0.5", min: 0 },
      { key: "alcohol", label: "Alcohol", type: "select", options: ["No consume", "Ocasional", "Semanal", "Diario"] },
      { key: "drugs", label: "Sustancias psicoactivas", type: "yesno", detail: "¿Cuál y frecuencia?" },
      { key: "exercise", label: "Actividad física", type: "select", options: ["Sedentario(a)", "1–2 veces por semana", "3 o más veces por semana", "Deportista"] },
      { key: "weightStable", label: "Peso estable en los últimos 6 meses", type: "select", options: ["Sí", "No: bajó de peso", "No: subió de peso"] },
      { key: "bariatric", label: "Cirugía bariátrica o pérdida masiva de peso", type: "yesno", detail: "Tipo, fecha y kg perdidos" },
    ],
  },
  {
    key: "familiares",
    title: "Antecedentes familiares",
    fields: [
      { key: "family", label: "Familiares de primer grado", type: "checks", options: ["Trombosis en familiares", "Cáncer de mama", "Diabetes", "Hipertensión", "Complicaciones con anestesia / hipertermia maligna", "Queloides"] },
      { key: "familyOther", label: "Otros / detalles", type: "text", wide: true },
    ],
  },
  {
    key: "examen",
    title: "Examen físico",
    fields: [
      { key: "bpSys", label: "TA sistólica", type: "number", unit: "mmHg" },
      { key: "bpDia", label: "TA diastólica", type: "number", unit: "mmHg" },
      { key: "hr", label: "Frecuencia cardiaca", type: "number", unit: "lpm" },
      { key: "rr", label: "Frecuencia respiratoria", type: "number", unit: "rpm" },
      { key: "spo2", label: "SatO₂", type: "number", unit: "%" },
      { key: "temp", label: "Temperatura", type: "number", unit: "°C", step: "0.1" },
      { key: "general", label: "Aspecto general", type: "text", wide: true },
      { key: "cardiopulm", label: "Cardiopulmonar", type: "text", wide: true },
      { key: "abdomenExam", label: "Abdomen", type: "text", wide: true },
      { key: "extremities", label: "Extremidades (edema, várices, pulsos)", type: "text", wide: true },
      { key: "skin", label: "Piel: calidad, elasticidad, estrías, cicatrices", type: "textarea", rows: 2 },
      { key: "fitzpatrick", label: "Fototipo de Fitzpatrick", type: "select", options: ["I", "II", "III", "IV", "V", "VI"] },
    ],
  },
  {
    key: "antropometria",
    title: "Evaluación antropométrica",
    fields: [
      { key: "weight", label: "Peso", type: "number", unit: "kg", step: "0.1" },
      { key: "height", label: "Talla", type: "number", unit: "cm" },
      {
        key: "bmi",
        label: "Índice de masa corporal",
        type: "computed",
        compute: (v) => {
          const b = bmi(v);
          return b ? `${b.toFixed(1)} kg/m² · ${bmiLabel(b)}` : "Ingrese peso y talla";
        },
      },
      { key: "waist", label: "Cintura", type: "number", unit: "cm" },
      { key: "hip", label: "Cadera", type: "number", unit: "cm" },
      {
        key: "whr",
        label: "Índice cintura / cadera",
        type: "computed",
        compute: (v) => {
          const w = num(v, "waist");
          const h = num(v, "hip");
          return w && h ? (w / h).toFixed(2) : "Ingrese cintura y cadera";
        },
      },
      { key: "targetWeight", label: "Peso objetivo / sugerido antes de cirugía", type: "number", unit: "kg", step: "0.1" },
    ],
  },
  {
    key: "mamas",
    title: "Evaluación de mamas",
    when: (v) => anyProc(v, ["Mamo", "Masto", "implantes", "Ginecomastia"]),
    fields: [
      { key: "braSize", label: "Talla actual (sostén)", type: "text", placeholder: "34B" },
      { key: "desiredSize", label: "Talla / volumen deseado", type: "text" },
      { key: "snR", label: "Esternón – pezón derecho", type: "number", unit: "cm", step: "0.5" },
      { key: "snL", label: "Esternón – pezón izquierdo", type: "number", unit: "cm", step: "0.5" },
      { key: "nfR", label: "Pezón – surco derecho (estirado)", type: "number", unit: "cm", step: "0.5" },
      { key: "nfL", label: "Pezón – surco izquierdo (estirado)", type: "number", unit: "cm", step: "0.5" },
      { key: "bwR", label: "Diámetro de base derecho", type: "number", unit: "cm", step: "0.5" },
      { key: "bwL", label: "Diámetro de base izquierdo", type: "number", unit: "cm", step: "0.5" },
      { key: "pinch", label: "Pellizco polo superior", type: "number", unit: "cm", step: "0.5" },
      { key: "ptosis", label: "Ptosis (Regnault)", type: "select", options: ["Sin ptosis", "Grado I", "Grado II", "Grado III", "Pseudoptosis", "Glandular"] },
      { key: "breastAsym", label: "Asimetrías / deformidades torácicas", type: "text", wide: true },
      { key: "breastMass", label: "Nódulos o masas palpables", type: "yesno", detail: "Descripción" },
      { key: "priorImplants", label: "Implantes previos", type: "yesno", detail: "Tipo, volumen, plano, año, contractura (Baker)" },
    ],
  },
  {
    key: "contorno",
    title: "Evaluación de abdomen y contorno corporal",
    when: (v) => anyProc(v, ["Abdomino", "Lipo", "Gluteo", "Braquio"]),
    fields: [
      { key: "fatZones", label: "Zonas de grasa localizada", type: "checks", options: ["Abdomen superior", "Abdomen inferior", "Flancos", "Espalda", "Brazos", "Muslos internos", "Muslos externos", "Rodillas", "Papada", "Glúteos"] },
      { key: "skinExcess", label: "Exceso cutáneo abdominal", type: "select", options: ["Ausente", "Leve (infraumbilical)", "Moderado", "Severo (delantal)"] },
      { key: "diastasis", label: "Diástasis de rectos", type: "number", unit: "cm", step: "0.5" },
      { key: "hernia", label: "Hernias (umbilical, incisional, inguinal)", type: "yesno", detail: "Tipo y tamaño" },
      { key: "scars", label: "Cicatrices abdominales previas", type: "text", wide: true },
      { key: "cellulite", label: "Celulitis", type: "select", options: ["Ausente", "Grado I", "Grado II", "Grado III"] },
    ],
  },
  {
    key: "nariz",
    title: "Evaluación nasal",
    when: (v) => anyProc(v, ["Rinoplastia"]),
    fields: [
      { key: "nasalSkin", label: "Piel nasal", type: "select", options: ["Delgada", "Media", "Gruesa / sebácea"] },
      { key: "dorsum", label: "Dorso (giba, desviación, ancho)", type: "text", wide: true },
      { key: "tip", label: "Punta (proyección, rotación, definición)", type: "text", wide: true },
      { key: "septum", label: "Septum / desviación septal", type: "text", wide: true },
      { key: "obstruction", label: "Obstrucción nasal / válvula (Cottle)", type: "yesno", detail: "Lado y grado" },
      { key: "turbinates", label: "Cornetes", type: "text" },
      { key: "nasalPrev", label: "Cirugía o trauma nasal previo", type: "yesno", detail: "Detalle" },
    ],
  },
  {
    key: "facial",
    title: "Evaluación facial y palpebral",
    when: (v) => anyProc(v, ["Blefaro", "Lifting", "Otoplastia"]),
    fields: [
      { key: "glogau", label: "Fotoenvejecimiento (Glogau)", type: "select", options: ["Tipo I", "Tipo II", "Tipo III", "Tipo IV"] },
      { key: "dermatochalasis", label: "Dermatocalasia superior", type: "select", options: ["Ausente", "Leve", "Moderada", "Severa (afecta campo visual)"] },
      { key: "fatBags", label: "Bolsas grasas palpebrales", type: "text", wide: true },
      { key: "lowerLid", label: "Laxitud párpado inferior (snap test)", type: "select", options: ["Normal", "Leve", "Moderada", "Severa"] },
      { key: "lidPtosis", label: "Ptosis palpebral", type: "yesno", detail: "Lado y mm" },
      { key: "dryEye", label: "Ojo seco", type: "yesno" },
      { key: "neck", label: "Cuello / papada / bandas platismales", type: "text", wide: true },
      { key: "ears", label: "Pabellones auriculares (deformidad)", type: "text", wide: true },
    ],
  },
  {
    key: "riesgo",
    title: "Riesgo quirúrgico y estudios",
    fields: [
      { key: "asa", label: "Clasificación ASA", type: "select", options: ["ASA I", "ASA II", "ASA III", "ASA IV"] },
      { key: "surgeryDuration", label: "Duración estimada de la cirugía", type: "select", options: ["Menos de 45 minutos", "Más de 45 minutos"] },
      {
        key: "vteExtra",
        label: "Factores adicionales de riesgo tromboembólico",
        type: "checks",
        options: ["Trombofilia conocida", "Embarazo o posparto (< 1 mes)", "Edema de miembros inferiores", "Reposo en cama previsto > 72 horas", "Cirugías combinadas en el mismo tiempo"],
      },
      {
        key: "capriniScore",
        label: "Puntaje de Caprini (orientativo)",
        type: "computed",
        compute: (v, c) => {
          const r = caprini(v, c);
          return `${r.score} puntos · riesgo ${r.level}${r.why.length ? ` — ${r.why.join(", ")}` : ""}`;
        },
      },
      {
        key: "labs",
        label: "Estudios solicitados",
        type: "checks",
        options: ["Hemograma", "PT / PTT / INR", "Glicemia", "HbA1c", "Creatinina / BUN", "Electrolitos", "TSH", "Prueba de embarazo", "Electrocardiograma", "Radiografía de tórax", "Ecografía / mamografía", "Ecografía de pared abdominal", "Valoración por anestesia", "Valoración por medicina interna / cardiología"],
      },
      { key: "labResults", label: "Resultados relevantes", type: "textarea", rows: 2 },
    ],
  },
  {
    key: "plan",
    title: "Diagnóstico y plan",
    fields: [
      { key: "diagnosis", label: "Diagnóstico principal (con código CIE-10 si aplica)", type: "text", wide: true, placeholder: "Ej.: Hipertrofia mamaria (N62)" },
      { key: "diagnosisOther", label: "Diagnósticos secundarios", type: "textarea", rows: 2 },
      { key: "plannedProcedures", label: "Procedimientos propuestos", type: "checks", options: PROCEDURE_OPTIONS },
      { key: "surgicalPlan", label: "Plan quirúrgico (técnica, implantes, zonas, abordaje)", type: "textarea", rows: 4 },
      { key: "anesthesia", label: "Anestesia propuesta", type: "select", options: ["General", "Regional", "Sedación + local", "Local"] },
      { key: "setting", label: "Modalidad", type: "select", options: ["Ambulatoria", "Hospitalización 24 horas", "Hospitalización más de 24 horas"] },
      { key: "instructions", label: "Indicaciones médicas y recomendaciones", type: "textarea", rows: 4 },
      { key: "nextVisit", label: "Próximo control", type: "date" },
    ],
  },
];

/** Campos que deben estar diligenciados para firmar una versión. */
export const REQUIRED_TO_SIGN: { key: string; label: string }[] = [
  { key: "reason", label: "Motivo de consulta" },
  { key: "allergies", label: "Alergias (escriba «Niega» si no tiene)" },
  { key: "diagnosis", label: "Diagnóstico principal" },
];

export function isFilled(v: Values[string]) {
  return Array.isArray(v) ? v.length > 0 : !!String(v ?? "").trim();
}
