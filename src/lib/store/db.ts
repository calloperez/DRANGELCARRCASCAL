"use client";

/**
 * Almacenamiento clínico en el dispositivo (IndexedDB).
 *
 * Todas las lecturas y escrituras de la app pasan por este módulo. Al conectar
 * Supabase se reemplaza la implementación de cada función por la consulta
 * equivalente (tablas en supabase/migrations) sin tocar las pantallas.
 *
 * Reglas clínicas que respeta:
 *  - Las versiones de historia clínica son inmutables (solo se agregan).
 *  - Notas, consentimientos y fotos no se borran: se anulan con motivo.
 *  - Cada acción queda en el registro de auditoría.
 */
import { openDB, type DBSchema, type IDBPDatabase } from "idb";

export type LocalPatient = {
  id: string;
  firstName: string;
  lastName: string;
  docType: "CC" | "CE" | "PA" | "TI" | "RC";
  docNumber: string;
  birthDate: string; // YYYY-MM-DD
  sex: "F" | "M";
  phone: string;
  whatsapp?: string;
  email?: string;
  address?: string;
  city?: string;
  occupation?: string;
  eps?: string;
  emergencyName?: string;
  emergencyRelation?: string;
  emergencyPhone?: string;
  source?: string;
  firstVisit: string; // YYYY-MM-DD
  createdAt: string;
};

export type RecordVersion = {
  id: string;
  patientId: string;
  version: number;
  content: Record<string, unknown>;
  signedBy: string;
  signedAt: string;
  changeReason?: string;
};

export type ClinicalNote = {
  id: string;
  patientId: string;
  text: string;
  author: string;
  createdAt: string;
  voidedAt?: string;
  voidReason?: string;
};

export type ConsentDoc = {
  id: string;
  patientId: string;
  templateKey: string;
  title: string;
  body: string; // texto completo tal como se firmó
  options?: Record<string, boolean>;
  patientSignature: string; // data URL PNG
  surgeonSignature: string;
  witnessName?: string;
  witnessSignature?: string;
  signedAt: string;
  contentHash: string; // SHA-256 del texto + opciones
  voidedAt?: string;
  voidReason?: string;
};

export type PhotoStage = "pre" | "intra" | "post";
export type ClinicalPhoto = {
  id: string;
  patientId: string;
  stage: PhotoStage;
  angle: string;
  takenAt: string; // YYYY-MM-DD
  procedure?: string;
  note?: string;
  blob: Blob;
  width: number;
  height: number;
  consentId: string;
  createdAt: string;
  voidedAt?: string;
  voidReason?: string;
};

export type AuditEntry = { id?: number; at: string; user: string; action: string; entity: string; entityId: string; detail?: string };

interface ClinicDB extends DBSchema {
  patients: { key: string; value: LocalPatient };
  recordVersions: { key: string; value: RecordVersion; indexes: { byPatient: string } };
  recordDrafts: { key: string; value: { patientId: string; content: Record<string, unknown>; updatedAt: string } };
  notes: { key: string; value: ClinicalNote; indexes: { byPatient: string } };
  consents: { key: string; value: ConsentDoc; indexes: { byPatient: string } };
  photos: { key: string; value: ClinicalPhoto; indexes: { byPatient: string } };
  audit: { key: number; value: AuditEntry };
}

export const CURRENT_USER = "Dr. Ángel Carrascal";

let dbPromise: Promise<IDBPDatabase<ClinicDB>> | null = null;
function db() {
  if (!dbPromise) {
    dbPromise = openDB<ClinicDB>("plastic-surgery-pro", 1, {
      upgrade(d) {
        d.createObjectStore("patients", { keyPath: "id" });
        d.createObjectStore("recordVersions", { keyPath: "id" }).createIndex("byPatient", "patientId");
        d.createObjectStore("recordDrafts", { keyPath: "patientId" });
        d.createObjectStore("notes", { keyPath: "id" }).createIndex("byPatient", "patientId");
        d.createObjectStore("consents", { keyPath: "id" }).createIndex("byPatient", "patientId");
        d.createObjectStore("photos", { keyPath: "id" }).createIndex("byPatient", "patientId");
        d.createObjectStore("audit", { keyPath: "id", autoIncrement: true });
      },
    });
  }
  return dbPromise;
}

/** Aviso a las pantallas abiertas para que recarguen. */
const CHANGE = "psp-store-change";
function changed(store: string) {
  window.dispatchEvent(new CustomEvent(CHANGE, { detail: store }));
}
export function onStoreChange(cb: (store: string) => void) {
  const h = (e: Event) => cb((e as CustomEvent<string>).detail);
  window.addEventListener(CHANGE, h);
  return () => window.removeEventListener(CHANGE, h);
}

async function audit(action: string, entity: string, entityId: string, detail?: string) {
  await (await db()).add("audit", { at: new Date().toISOString(), user: CURRENT_USER, action, entity, entityId, detail });
}

const uid = () => crypto.randomUUID();
const now = () => new Date().toISOString();

/* ---------- Pacientes ---------- */
export async function listLocalPatients() {
  return (await db()).getAll("patients");
}
export async function getLocalPatient(id: string) {
  return (await db()).get("patients", id);
}
export async function createPatient(data: Omit<LocalPatient, "id" | "createdAt">) {
  const d = await db();
  const dup = (await d.getAll("patients")).find((p) => p.docType === data.docType && p.docNumber === data.docNumber);
  if (dup) throw new Error(`Ya existe un paciente con ${data.docType} ${data.docNumber}: ${dup.firstName} ${dup.lastName}.`);
  const p: LocalPatient = { ...data, id: `l-${uid().slice(0, 8)}`, createdAt: now() };
  await d.put("patients", p);
  await audit("CREAR", "paciente", p.id);
  changed("patients");
  return p;
}
export async function updatePatient(p: LocalPatient) {
  await (await db()).put("patients", p);
  await audit("EDITAR", "paciente", p.id);
  changed("patients");
}

/* ---------- Historia clínica ---------- */
export async function listRecordVersions(patientId: string) {
  const list = await (await db()).getAllFromIndex("recordVersions", "byPatient", patientId);
  return list.sort((a, b) => a.version - b.version);
}
export async function signRecordVersion(patientId: string, content: Record<string, unknown>, changeReason?: string) {
  const d = await db();
  const prev = await listRecordVersions(patientId);
  const v: RecordVersion = {
    id: uid(),
    patientId,
    version: (prev.at(-1)?.version ?? 0) + 1,
    content,
    signedBy: CURRENT_USER,
    signedAt: now(),
    changeReason,
  };
  await d.add("recordVersions", v);
  await d.delete("recordDrafts", patientId);
  await audit("FIRMAR", "historia_clinica", patientId, `versión ${v.version}`);
  changed("recordVersions");
  return v;
}
export async function getDraft(patientId: string) {
  return (await db()).get("recordDrafts", patientId);
}
export async function saveDraft(patientId: string, content: Record<string, unknown>) {
  await (await db()).put("recordDrafts", { patientId, content, updatedAt: now() });
}
export async function discardDraft(patientId: string) {
  await (await db()).delete("recordDrafts", patientId);
}

/* ---------- Evolución ---------- */
export async function listNotes(patientId: string) {
  const list = await (await db()).getAllFromIndex("notes", "byPatient", patientId);
  return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export async function addNote(patientId: string, text: string) {
  const n: ClinicalNote = { id: uid(), patientId, text, author: CURRENT_USER, createdAt: now() };
  await (await db()).add("notes", n);
  await audit("CREAR", "evolucion", n.id);
  changed("notes");
}
export async function voidNote(id: string, reason: string) {
  const d = await db();
  const n = await d.get("notes", id);
  if (!n) return;
  await d.put("notes", { ...n, voidedAt: now(), voidReason: reason });
  await audit("ANULAR", "evolucion", id, reason);
  changed("notes");
}

/* ---------- Consentimientos ---------- */
export async function listConsents(patientId: string) {
  const list = await (await db()).getAllFromIndex("consents", "byPatient", patientId);
  return list.sort((a, b) => b.signedAt.localeCompare(a.signedAt));
}
export async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export async function saveConsent(c: Omit<ConsentDoc, "id" | "signedAt" | "contentHash">) {
  const signedAt = now();
  const contentHash = await sha256(`${c.body}|${JSON.stringify(c.options ?? {})}|${signedAt}`);
  const doc: ConsentDoc = { ...c, id: uid(), signedAt, contentHash };
  await (await db()).add("consents", doc);
  await audit("FIRMAR", "consentimiento", doc.id, c.title);
  changed("consents");
  return doc;
}
export async function voidConsent(id: string, reason: string) {
  const d = await db();
  const c = await d.get("consents", id);
  if (!c) return;
  await d.put("consents", { ...c, voidedAt: now(), voidReason: reason });
  await audit("REVOCAR", "consentimiento", id, reason);
  changed("consents");
}
/** Consentimiento fotográfico vigente (requisito para cargar fotos). */
export async function activePhotoConsent(patientId: string) {
  return (await listConsents(patientId)).find((c) => c.templateKey === "fotografia" && !c.voidedAt);
}

/* ---------- Fotos ---------- */
export async function listPhotos(patientId: string) {
  const list = await (await db()).getAllFromIndex("photos", "byPatient", patientId);
  return list.sort((a, b) => a.takenAt.localeCompare(b.takenAt) || a.createdAt.localeCompare(b.createdAt));
}
export async function listAllPhotos() {
  return (await db()).getAll("photos");
}
export async function addPhoto(p: Omit<ClinicalPhoto, "id" | "createdAt">) {
  const photo: ClinicalPhoto = { ...p, id: uid(), createdAt: now() };
  await (await db()).add("photos", photo);
  await audit("CARGAR", "foto", photo.id, `${p.stage} · ${p.angle}`);
  changed("photos");
  return photo;
}
export async function voidPhoto(id: string, reason: string) {
  const d = await db();
  const p = await d.get("photos", id);
  if (!p) return;
  await d.put("photos", { ...p, voidedAt: now(), voidReason: reason });
  await audit("ANULAR", "foto", id, reason);
  changed("photos");
}

/* ---------- Auditoría ---------- */
export async function listAudit(limit = 100) {
  const all = await (await db()).getAll("audit");
  return all.reverse().slice(0, limit);
}
