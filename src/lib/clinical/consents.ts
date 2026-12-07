/**
 * Plantillas de consentimiento informado para cirugía plástica.
 * Texto base: el cirujano debe revisarlo y ajustarlo a su práctica y a la
 * normativa vigente (Ley 23 de 1981, Resolución 1995 de 1999, Ley 1581 de 2012).
 */

export type ConsentTemplate = {
  key: string;
  title: string;
  procedure: string;
  description: string;
  benefits: string;
  specificRisks: string[];
  alternatives: string;
  postop: string;
  /** Opciones que el paciente marca (solo fotografía). */
  options?: { key: string; label: string; required?: boolean }[];
};

export const GENERAL_RISKS = [
  "Sangrado o hematoma que puede requerir drenaje o reintervención.",
  "Seroma (acumulación de líquido) que puede requerir punciones.",
  "Infección de la herida o del sitio operatorio.",
  "Apertura de la herida (dehiscencia) y retraso de la cicatrización.",
  "Necrosis (pérdida) parcial de piel o tejidos.",
  "Cicatrices visibles, hipertróficas o queloides; cambios de color de la piel.",
  "Asimetrías y resultado estético diferente al esperado, con posible necesidad de retoques.",
  "Cambios de sensibilidad (adormecimiento o hipersensibilidad), temporales o permanentes.",
  "Trombosis venosa profunda y embolia pulmonar.",
  "Reacciones a medicamentos, materiales o a la anestesia; complicaciones cardiopulmonares.",
  "De manera excepcional, complicaciones graves que pueden poner en riesgo la vida.",
];

const STANDARD_POSTOP =
  "Debo cumplir las indicaciones postoperatorias, asistir a los controles programados, usar las prendas o vendajes indicados, no fumar ni usar nicotina antes y después de la cirugía, y consultar de inmediato ante fiebre, dolor intenso, sangrado, dificultad para respirar o dolor/inflamación en las piernas.";

export const CONSENT_TEMPLATES: ConsentTemplate[] = [
  {
    key: "aumento",
    title: "Consentimiento informado · Mamoplastia de aumento",
    procedure: "Mamoplastia de aumento con implantes",
    description:
      "Procedimiento para aumentar el volumen y mejorar la forma de las mamas mediante la colocación de implantes, a través de una incisión (submamaria, periareolar o axilar), en un plano subglandular, subfascial o submuscular según el criterio del cirujano.",
    benefits: "Aumento del volumen mamario y mejoría de la forma, la proporción corporal y la simetría.",
    specificRisks: [
      "Contractura capsular (endurecimiento alrededor del implante) que puede requerir cirugía.",
      "Ruptura, desplazamiento o rotación del implante; ondulaciones visibles o palpables.",
      "Malposición del surco o del implante; asimetría de volumen o altura.",
      "Cambios en la sensibilidad del pezón y la areola.",
      "Interferencia en mamografías: deberá informar que tiene implantes.",
      "Linfoma anaplásico de células grandes asociado a implantes (BIA-ALCL), poco frecuente y más relacionado con implantes texturizados.",
      "Síntomas sistémicos que algunas pacientes atribuyen a los implantes (enfermedad por implantes mamarios).",
      "Los implantes no son dispositivos de por vida; puede requerirse recambio o retiro en el futuro.",
    ],
    alternatives: "No operarse, uso de prendas o prótesis externas, transferencia de grasa autóloga.",
    postop: STANDARD_POSTOP + " Usaré el sostén indicado y evitaré esfuerzos con los brazos durante el tiempo señalado.",
  },
  {
    key: "reduccion",
    title: "Consentimiento informado · Mamoplastia reductora / Mastopexia",
    procedure: "Mamoplastia reductora o mastopexia (levantamiento mamario)",
    description:
      "Procedimiento para reducir el volumen y/o elevar y remodelar las mamas, reubicando el complejo areola-pezón y retirando piel y glándula según el patrón de incisión (periareolar, vertical o en T invertida) definido por el cirujano.",
    benefits: "Mejoría de la forma y posición de las mamas; en la reducción, alivio de síntomas como dolor de espalda, cuello y hombros.",
    specificRisks: [
      "Pérdida parcial o total del complejo areola-pezón por compromiso de la circulación.",
      "Alteración o pérdida permanente de la sensibilidad del pezón.",
      "Dificultad o imposibilidad para la lactancia.",
      "Cicatrices extensas y visibles alrededor de la areola, vertical y/o en el surco.",
      "Asimetría de tamaño, forma o posición de las areolas.",
      "Necrosis grasa (zonas endurecidas) y recurrencia de la caída con el tiempo, el embarazo o cambios de peso.",
    ],
    alternatives: "No operarse, sostén de soporte, fisioterapia; en mastopexia, uso de implantes según el caso.",
    postop: STANDARD_POSTOP,
  },
  {
    key: "abdominoplastia",
    title: "Consentimiento informado · Abdominoplastia",
    procedure: "Abdominoplastia",
    description:
      "Procedimiento para retirar el exceso de piel y grasa del abdomen, con plicatura (reparación) de los músculos rectos cuando hay diástasis, y reposicionamiento del ombligo. Deja una cicatriz baja de lado a lado y una alrededor del ombligo.",
    benefits: "Abdomen más plano y firme, mejoría del contorno y de la diástasis de rectos.",
    specificRisks: [
      "Necrosis de la piel del colgajo abdominal, más frecuente en fumadores.",
      "Seroma que requiere punciones repetidas o drenaje prolongado.",
      "Cicatriz larga visible; posibles «orejas de perro» en los extremos que requieran retoque.",
      "Alteración de la forma, posición o circulación del ombligo.",
      "Adormecimiento de la piel del abdomen inferior, que puede ser permanente.",
      "Mayor riesgo de trombosis venosa y embolia pulmonar que otros procedimientos estéticos.",
      "Recurrencia de la diástasis o aparición de hernias.",
    ],
    alternatives: "No operarse, ejercicio y control de peso, liposucción aislada, mini-abdominoplastia según el caso.",
    postop: STANDARD_POSTOP + " Mantendré la posición semiflexionada y la faja el tiempo indicado.",
  },
  {
    key: "liposuccion",
    title: "Consentimiento informado · Liposucción / Lipoescultura",
    procedure: "Liposucción, lipoescultura y/o transferencia de grasa",
    description:
      "Procedimiento para extraer grasa localizada mediante cánulas a través de pequeñas incisiones y, cuando se indica, reinyectarla en otras zonas (glúteos, caderas u otras) para mejorar el contorno corporal.",
    benefits: "Mejoría del contorno corporal en las zonas tratadas. No es un tratamiento para bajar de peso.",
    specificRisks: [
      "Irregularidades, ondulaciones o depresiones de la piel; asimetrías de contorno.",
      "Pérdida de sangre que puede causar anemia y requerir transfusión.",
      "Perforación de órganos internos (abdomen o tórax), complicación poco frecuente pero grave.",
      "Embolia grasa, especialmente en la transferencia de grasa a glúteos; complicación grave.",
      "Reabsorción parcial de la grasa transferida, con posible necesidad de nuevas sesiones.",
      "Fibrosis, endurecimiento, hiperpigmentación o cambios de color en la piel.",
      "Seroma y edema prolongado.",
    ],
    alternatives: "No operarse, dieta y ejercicio, tratamientos no quirúrgicos de reducción de grasa.",
    postop: STANDARD_POSTOP + " Usaré la faja de compresión y asistiré a los drenajes linfáticos indicados.",
  },
  {
    key: "rinoplastia",
    title: "Consentimiento informado · Rinoplastia",
    procedure: "Rinoplastia (con o sin septoplastia)",
    description:
      "Procedimiento para modificar la forma de la nariz (dorso, punta, ancho) y, cuando se indica, corregir el tabique para mejorar la respiración, mediante técnica abierta o cerrada e injertos de cartílago si son necesarios.",
    benefits: "Mejoría de la forma y armonía de la nariz y, en su caso, de la función respiratoria.",
    specificRisks: [
      "Inflamación que puede tardar meses en resolverse por completo, en especial en piel gruesa.",
      "Obstrucción o dificultad para respirar por la nariz.",
      "Asimetrías o irregularidades del dorso o la punta que pueden requerir rinoplastia de revisión.",
      "Perforación del tabique; sangrado nasal.",
      "Alteración temporal del olfato; adormecimiento de la punta y de los dientes superiores.",
      "Equimosis (morados) alrededor de los ojos.",
    ],
    alternatives: "No operarse; rinomodelación con rellenos en casos seleccionados (con sus propios riesgos).",
    postop: STANDARD_POSTOP + " Evitaré golpes y el uso de gafas apoyadas sobre la nariz durante el tiempo indicado.",
  },
  {
    key: "blefaroplastia",
    title: "Consentimiento informado · Blefaroplastia",
    procedure: "Blefaroplastia superior y/o inferior",
    description: "Procedimiento para retirar o reposicionar el exceso de piel, músculo y bolsas de grasa de los párpados superiores y/o inferiores.",
    benefits: "Mirada más descansada; en párpados superiores, posible mejoría del campo visual.",
    specificRisks: [
      "Ojo seco, irritación o lagrimeo.",
      "Dificultad temporal o permanente para cerrar completamente los ojos.",
      "Descenso o eversión del párpado inferior (ectropión) que puede requerir corrección.",
      "Asimetría de los párpados o de las cicatrices.",
      "Visión borrosa transitoria.",
      "Hematoma detrás del ojo con riesgo de pérdida de la visión, complicación excepcional que requiere atención urgente.",
    ],
    alternatives: "No operarse; tratamientos no quirúrgicos (toxina, láser, rellenos) en casos seleccionados.",
    postop: STANDARD_POSTOP + " Aplicaré compresas frías y lubricantes oculares según indicación.",
  },
  {
    key: "lifting",
    title: "Consentimiento informado · Lifting facial / cervical",
    procedure: "Ritidoplastia (lifting facial y/o cervical)",
    description:
      "Procedimiento para reposicionar los tejidos profundos de la cara y el cuello (SMAS/platisma) y retirar el exceso de piel, con incisiones alrededor de las orejas y en la línea del cabello.",
    benefits: "Mejoría de la flacidez del tercio medio, línea mandibular y cuello.",
    specificRisks: [
      "Lesión de ramas del nervio facial, con debilidad de músculos de la cara, habitualmente temporal.",
      "Adormecimiento del lóbulo de la oreja y de la mejilla.",
      "Hematoma, más frecuente en hombres e hipertensos.",
      "Pérdida de cabello en las cicatrices o cambios en la línea del cabello.",
      "Necrosis de piel detrás de las orejas, más frecuente en fumadores.",
      "Deformidad del lóbulo de la oreja o cicatrices visibles.",
    ],
    alternatives: "No operarse; tratamientos no quirúrgicos (hilos, rellenos, toxina, tecnologías de energía).",
    postop: STANDARD_POSTOP + " Mantendré la cabeza elevada y controlaré la presión arterial.",
  },
  {
    key: "otoplastia",
    title: "Consentimiento informado · Otoplastia",
    procedure: "Otoplastia",
    description: "Procedimiento para corregir la forma y la posición de las orejas prominentes mediante el remodelado del cartílago a través de una incisión detrás de la oreja.",
    benefits: "Orejas mejor posicionadas y más simétricas.",
    specificRisks: [
      "Recurrencia parcial de la prominencia.",
      "Sobrecorrección o contornos poco naturales.",
      "Asimetría entre ambas orejas.",
      "Hematoma o infección del cartílago (condritis).",
      "Puntos de sutura visibles o palpables.",
    ],
    alternatives: "No operarse; en recién nacidos, moldeadores no quirúrgicos.",
    postop: STANDARD_POSTOP + " Usaré la banda elástica indicada, especialmente al dormir.",
  },
  {
    key: "general",
    title: "Consentimiento informado · Procedimiento de cirugía plástica",
    procedure: "Procedimiento descrito en las observaciones",
    description: "Procedimiento de cirugía plástica estética, reconstructiva o funcional según el plan quirúrgico explicado por el cirujano y descrito en las observaciones de este documento.",
    benefits: "Los descritos por el cirujano según el plan quirúrgico.",
    specificRisks: [],
    alternatives: "Las explicadas por el cirujano, incluida la opción de no operarse.",
    postop: STANDARD_POSTOP,
  },
  {
    key: "fotografia",
    title: "Consentimiento para fotografía clínica",
    procedure: "Toma y uso de fotografías clínicas",
    description:
      "Autorizo la toma de fotografías y videos de las zonas a tratar antes, durante y después del procedimiento. Forman parte de mi historia clínica, se guardan de forma confidencial y solo las consulta el personal autorizado.",
    benefits: "Permiten planear la cirugía, documentar la evolución y comparar resultados.",
    specificRisks: [],
    alternatives: "Puedo autorizar solo el uso clínico. Puedo revocar en cualquier momento las autorizaciones de uso adicional, sin efecto sobre las publicaciones hechas antes de la revocatoria.",
    postop: "",
    options: [
      { key: "clinical", label: "Uso clínico en mi historia clínica (necesario para el seguimiento)", required: true },
      { key: "academic", label: "Uso académico: docencia, congresos y publicaciones científicas, sin mostrar mi identidad" },
      { key: "advertising", label: "Uso publicitario en redes sociales y página web del consultorio" },
      { key: "face", label: "Autorizo que se muestre mi rostro en usos académicos o publicitarios" },
    ],
  },
];

export function templateFor(procedure: string): string {
  const p = procedure.toLowerCase();
  if (p.includes("aumento") || p.includes("implantes")) return "aumento";
  if (p.includes("reductora") || p.includes("mastopexia")) return "reduccion";
  if (p.includes("abdomino")) return "abdominoplastia";
  if (p.includes("lipo") || p.includes("gluteo")) return "liposuccion";
  if (p.includes("rino")) return "rinoplastia";
  if (p.includes("blefaro")) return "blefaroplastia";
  if (p.includes("lifting")) return "lifting";
  if (p.includes("otoplastia")) return "otoplastia";
  return "general";
}

/** Texto completo del consentimiento con los datos del paciente. */
export function renderConsentText(
  t: ConsentTemplate,
  d: { patient: string; doc: string; age: number; city: string; date: string; notes?: string; representative?: string },
) {
  const lines: string[] = [];
  if (d.age < 18)
    lines.push(
      `En ${d.city}, el ${d.date}, yo ${d.representative?.trim() || "(nombre del representante legal)"}, en calidad de representante legal de ${d.patient}, menor de edad (${d.age} años), identificado(a) con ${d.doc}, declaro en su nombre:`,
    );
  else lines.push(`En ${d.city}, el ${d.date}, yo ${d.patient}, mayor de edad (${d.age} años), identificado(a) con ${d.doc}, en pleno uso de mis facultades, declaro:`);
  lines.push(`PROCEDIMIENTO: ${t.procedure}.`);
  lines.push(`EN QUÉ CONSISTE: ${t.description}`);
  lines.push(`BENEFICIOS ESPERADOS: ${t.benefits}`);
  if (t.key !== "fotografia") {
    lines.push("RIESGOS GENERALES: Se me explicó que toda cirugía tiene riesgos, entre ellos:");
    GENERAL_RISKS.forEach((r) => lines.push(`• ${r}`));
    if (t.specificRisks.length) {
      lines.push("RIESGOS PROPIOS DE ESTE PROCEDIMIENTO:");
      t.specificRisks.forEach((r) => lines.push(`• ${r}`));
    }
    lines.push(
      "ANESTESIA: El tipo de anestesia será definido y explicado por el médico anestesiólogo, con quien firmaré un consentimiento aparte.",
    );
  }
  lines.push(`ALTERNATIVAS: ${t.alternatives}`);
  if (t.postop) lines.push(`MIS COMPROMISOS: ${t.postop}`);
  if (d.notes?.trim()) lines.push(`OBSERVACIONES ESPECÍFICAS DEL CASO: ${d.notes.trim()}`);
  if (t.key !== "fotografia") {
    lines.push(
      "Entiendo que la medicina no es una ciencia exacta y que no se me ha garantizado un resultado específico. Declaro que he informado con veracidad mis antecedentes, medicamentos y hábitos. Autorizo al cirujano y a su equipo a realizar el procedimiento descrito y las modificaciones que sean necesarias durante la cirugía por causas imprevistas, en mi beneficio.",
    );
  }
  lines.push(
    "Declaro que leí este documento, que el Dr. Ángel Carrascal me explicó en lenguaje claro el procedimiento, sus riesgos y alternativas, que pude hacer todas mis preguntas y que fueron respondidas a mi satisfacción. Sé que puedo revocar este consentimiento antes del procedimiento.",
  );
  return lines.join("\n");
}
