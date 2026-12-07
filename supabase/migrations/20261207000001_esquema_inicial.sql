-- =====================================================================
-- Plastic Surgery Pro — esquema inicial (Fase 1, se aplica en la Fase 2)
-- Consultorio Dr. Ángel Carrascal · Colombia
-- Principios:
--   * Toda fila pertenece a una clínica (clinic_id) y se filtra con RLS.
--   * Los registros clínicos no se borran: se versionan y se anulan con motivo.
--   * audit_log solo admite inserción.
-- =====================================================================

create extension if not exists pg_trgm;

-- ---------- Tipos ----------
create type app_role as enum ('owner', 'surgeon', 'assistant', 'secretary', 'accounting');
create type doc_type as enum ('CC', 'CE', 'PA', 'TI', 'RC', 'PPT');
create type crm_stage as enum (
  'nuevo', 'primera_pendiente', 'consulta_realizada', 'presupuesto_enviado', 'en_evaluacion',
  'cirugia_confirmada', 'cirugia_realizada', 'seguimiento', 'inactivo'
);
create type appointment_type as enum (
  'primera_consulta', 'seguimiento', 'prequirurgica', 'cirugia', 'control_postop', 'virtual'
);
create type appointment_status as enum ('pendiente', 'confirmada', 'atendida', 'inasistencia', 'cancelada');
create type photo_stage as enum ('pre', 'intra', 'post');
create type budget_status as enum ('borrador', 'enviado', 'aceptado', 'rechazado', 'vencido');
create type surgery_status as enum ('programada', 'preparacion_completa', 'realizada', 'cancelada', 'reprogramada');

-- ---------- Organización y acceso ----------
create table clinics (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  legal_id text,                        -- NIT
  city text,
  timezone text not null default 'America/Bogota',
  currency char(3) not null default 'COP',
  idle_timeout_minutes int not null default 15 check (idle_timeout_minutes between 5 and 60),
  created_at timestamptz not null default now()
);

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null,
  professional_registry text,           -- Registro médico (RETHUS)
  specialty text,
  created_at timestamptz not null default now()
);

create table clinic_members (
  clinic_id uuid not null references clinics on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role app_role not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (clinic_id, user_id)
);

create table surgical_centers (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics on delete cascade,
  name text not null,
  address text,
  phone text,
  active boolean not null default true
);

-- ---------- Funciones de permisos ----------
create or replace function is_member(p_clinic uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from clinic_members
    where clinic_id = p_clinic and user_id = auth.uid() and active
  );
$$;

create or replace function has_role(p_clinic uuid, p_roles app_role[])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from clinic_members
    where clinic_id = p_clinic and user_id = auth.uid() and active and role = any (p_roles)
  );
$$;

-- Atajos legibles para las políticas
create or replace function is_clinical(p_clinic uuid) returns boolean language sql stable as $$
  select has_role(p_clinic, array['owner', 'surgeon', 'assistant']::app_role[]);
$$;
create or replace function is_surgeon(p_clinic uuid) returns boolean language sql stable as $$
  select has_role(p_clinic, array['owner', 'surgeon']::app_role[]);
$$;
create or replace function is_front_desk(p_clinic uuid) returns boolean language sql stable as $$
  select has_role(p_clinic, array['owner', 'surgeon', 'assistant', 'secretary']::app_role[]);
$$;
create or replace function is_finance(p_clinic uuid) returns boolean language sql stable as $$
  select has_role(p_clinic, array['owner', 'surgeon', 'secretary', 'accounting']::app_role[]);
$$;

-- ---------- Pacientes ----------
create table lead_sources (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics on delete cascade,
  name text not null,
  unique (clinic_id, name)
);

create table patients (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics,
  first_name text not null check (length(trim(first_name)) > 0),
  last_name text not null check (length(trim(last_name)) > 0),
  document_type doc_type not null default 'CC',
  document_number text not null,
  birth_date date not null check (birth_date <= current_date),
  phone text,
  whatsapp text,
  email text,
  address text,
  city text,
  first_visit_date date,
  lead_source_id uuid references lead_sources,
  crm_stage crm_stage not null default 'nuevo',
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,                -- borrado lógico (datos administrativos)
  unique (clinic_id, document_type, document_number)
);
-- La edad se calcula al consultar: date_part('year', age(birth_date)); nunca se guarda.
create index patients_search_idx on patients using gin (
  (lower(first_name || ' ' || last_name || ' ' || document_number || ' ' || coalesce(regexp_replace(phone, '\D', '', 'g'), ''))) gin_trgm_ops
);

create table emergency_contacts (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics,
  patient_id uuid not null references patients on delete cascade,
  full_name text not null,
  relationship text,
  phone text not null
);

create table communication_preferences (
  patient_id uuid primary key references patients on delete cascade,
  clinic_id uuid not null references clinics,
  whatsapp_allowed boolean not null default false,
  email_allowed boolean not null default false,
  sms_allowed boolean not null default false,
  quiet_hours text,                      -- p. ej. '20:00-08:00'
  topics text[] not null default '{}',   -- recordatorios, indicaciones, promociones…
  authorized_at timestamptz,
  updated_at timestamptz not null default now()
);

-- ---------- Historia clínica (versionada, sin borrado) ----------
create table clinical_records (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics,
  patient_id uuid not null unique references patients,
  current_version int not null default 0,
  created_at timestamptz not null default now()
);

create table clinical_record_versions (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics,
  record_id uuid not null references clinical_records,
  version int not null,
  content jsonb not null,                -- motivo, enfermedad actual, antecedentes, examen, diagnóstico, plan…
  signed_by uuid not null default auth.uid() references auth.users,
  signed_at timestamptz not null default now(),
  change_reason text,
  unique (record_id, version)
);

create table clinical_notes (                -- evolución clínica
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics,
  patient_id uuid not null references patients,
  note text not null,
  author_id uuid not null default auth.uid() references auth.users,
  created_at timestamptz not null default now(),
  voided_at timestamptz,
  void_reason text,
  check ((voided_at is null) = (void_reason is null))
);

-- ---------- Agenda ----------
create table appointments (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics,
  patient_id uuid references patients,
  type appointment_type not null,
  starts_at timestamptz not null,
  duration_min int not null check (duration_min between 5 and 720),
  status appointment_status not null default 'pendiente',
  professional_id uuid references auth.users,
  surgery_id uuid,
  notes text,
  cancel_reason text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users
);
create index appointments_day_idx on appointments (clinic_id, starts_at);

create table schedule_blocks (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics,
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  reason text
);

-- ---------- Cirugías ----------
create table procedures (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics,
  name text not null,
  default_fee numeric(14, 2),
  active boolean not null default true,
  unique (clinic_id, name)
);

create table surgeries (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics,
  patient_id uuid not null references patients,
  scheduled_at timestamptz not null,
  surgical_center_id uuid references surgical_centers,
  surgeon_id uuid references auth.users,
  status surgery_status not null default 'programada',
  anesthesia_assessment text,
  risks text,
  budget_id uuid,
  operative_report jsonb,
  created_at timestamptz not null default now()
);
alter table appointments add constraint appointments_surgery_fk foreign key (surgery_id) references surgeries;

create table surgery_procedures (
  surgery_id uuid not null references surgeries on delete cascade,
  procedure_id uuid not null references procedures,
  clinic_id uuid not null references clinics,
  primary key (surgery_id, procedure_id)
);

create table surgery_team (
  surgery_id uuid not null references surgeries on delete cascade,
  clinic_id uuid not null references clinics,
  member_name text not null,
  role text not null,                    -- anestesiólogo, ayudante, instrumentadora…
  primary key (surgery_id, member_name, role)
);

create table checklist_templates (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics,
  name text not null,
  items jsonb not null                    -- [{ "label": "Hemograma", "required": true }, …]
);

create table surgery_checklist_items (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics,
  surgery_id uuid not null references surgeries on delete cascade,
  label text not null,
  required boolean not null default true,
  done_at timestamptz,
  done_by uuid references auth.users
);

-- ---------- Fotografías ----------
create table photo_consents (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics,
  patient_id uuid not null references patients,
  clinical_use boolean not null default true,
  advertising_use boolean not null default false,
  advertising_scope text[] not null default '{}',   -- redes, web, congresos
  face_visible_allowed boolean not null default false,
  signed_at timestamptz not null default now(),
  revoked_at timestamptz,
  document_id uuid
);

create table photos (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics,
  patient_id uuid not null references patients,
  surgery_id uuid references surgeries,
  followup_visit_id uuid,
  stage photo_stage not null,
  view_angle text,                        -- frontal, perfil derecho, 3/4 izquierdo…
  taken_at date not null,
  storage_path text not null unique,      -- bucket privado clinical-photos
  consent_id uuid not null references photo_consents,
  uploaded_by uuid not null default auth.uid() references auth.users,
  created_at timestamptz not null default now(),
  voided_at timestamptz,
  void_reason text
);

-- ---------- Seguimiento postoperatorio ----------
create table followup_protocols (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics,
  procedure_id uuid references procedures,   -- null = protocolo por defecto
  days int[] not null default '{1,3,7,15,30,60,90,182,365}'
);

create table followup_visits (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics,
  surgery_id uuid not null references surgeries,
  patient_id uuid not null references patients,
  day_offset int not null,
  due_date date not null,
  completed_at timestamptz,
  pain smallint check (pain between 0 and 10),
  edema text, ecchymosis text, wounds text, healing text,
  infection_signs text, complications text, aesthetic_progress text,
  medical_plan text,
  flagged_for_review boolean not null default false,   -- solo lo marca un profesional
  flag_note text,
  next_visit_date date,
  recorded_by uuid references auth.users
);
alter table photos add constraint photos_followup_fk foreign key (followup_visit_id) references followup_visits;

-- ---------- Finanzas ----------
create table budgets (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics,
  patient_id uuid not null references patients,
  status budget_status not null default 'borrador',
  discount numeric(14, 2) not null default 0 check (discount >= 0),
  discount_authorized_by uuid references auth.users,
  deposit numeric(14, 2) not null default 0,
  valid_until date,
  sent_at timestamptz,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users,
  check (discount = 0 or discount_authorized_by is not null)
);
alter table surgeries add constraint surgeries_budget_fk foreign key (budget_id) references budgets;

create table budget_items (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics,
  budget_id uuid not null references budgets on delete cascade,
  concept text not null,                 -- honorarios, quirófano, anestesia, insumos, prótesis…
  procedure_id uuid references procedures,
  amount numeric(14, 2) not null check (amount >= 0)
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics,
  budget_id uuid not null references budgets,
  patient_id uuid not null references patients,
  amount numeric(14, 2) not null check (amount > 0),
  method text not null,                  -- efectivo, transferencia, tarjeta…
  paid_at timestamptz not null default now(),
  receipt_number bigint generated always as identity,
  recorded_by uuid not null default auth.uid() references auth.users,
  voided_at timestamptz,
  void_reason text
);

-- ---------- Auditoría ----------
create table audit_log (
  id bigint generated always as identity primary key,
  clinic_id uuid,
  user_id uuid default auth.uid(),
  action text not null,                  -- INSERT, UPDATE, DELETE, READ
  table_name text not null,
  row_id uuid,
  before jsonb,
  after jsonb,
  at timestamptz not null default now()
);

create or replace function audit_trigger() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into audit_log (clinic_id, action, table_name, row_id, before, after)
  values (
    coalesce((to_jsonb(new) ->> 'clinic_id')::uuid, (to_jsonb(old) ->> 'clinic_id')::uuid),
    tg_op, tg_table_name,
    coalesce((to_jsonb(new) ->> 'id')::uuid, (to_jsonb(old) ->> 'id')::uuid),
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end
  );
  return coalesce(new, old);
end $$;

-- Registra lecturas de historia clínica y fotos (llamado desde el servidor al abrirlas)
create or replace function log_read(p_clinic uuid, p_table text, p_row uuid)
returns void language sql security definer set search_path = public as $$
  insert into audit_log (clinic_id, action, table_name, row_id) values (p_clinic, 'READ', p_table, p_row);
$$;

-- Bloqueo de borrado físico en tablas clínicas
create or replace function forbid_delete() returns trigger language plpgsql as $$
begin
  raise exception 'Los registros clínicos no se eliminan: anúlelos indicando el motivo (tabla %).', tg_table_name;
end $$;

create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
create trigger patients_touch before update on patients for each row execute function touch_updated_at();

do $$
declare t text;
begin
  foreach t in array array[
    'patients', 'emergency_contacts', 'clinical_records', 'clinical_record_versions', 'clinical_notes',
    'appointments', 'surgeries', 'surgery_checklist_items', 'photos', 'photo_consents',
    'followup_visits', 'budgets', 'budget_items', 'payments', 'clinic_members'
  ] loop
    execute format('create trigger %I_audit after insert or update or delete on %I for each row execute function audit_trigger()', t, t);
  end loop;
  foreach t in array array['clinical_record_versions', 'clinical_notes', 'photos', 'followup_visits', 'payments'] loop
    execute format('create trigger %I_no_delete before delete on %I for each row execute function forbid_delete()', t, t);
  end loop;
end $$;

-- Las versiones de historia clínica son inmutables
create or replace function forbid_update() returns trigger language plpgsql as $$
begin
  raise exception 'Las versiones firmadas de la historia clínica no se modifican; cree una versión nueva.';
end $$;
create trigger clinical_record_versions_immutable before update on clinical_record_versions
  for each row execute function forbid_update();

-- ---------- Row Level Security ----------
do $$
declare t text;
begin
  foreach t in array array[
    'clinics', 'profiles', 'clinic_members', 'surgical_centers', 'lead_sources', 'patients',
    'emergency_contacts', 'communication_preferences', 'clinical_records', 'clinical_record_versions',
    'clinical_notes', 'appointments', 'schedule_blocks', 'procedures', 'surgeries', 'surgery_procedures',
    'surgery_team', 'checklist_templates', 'surgery_checklist_items', 'photo_consents', 'photos',
    'followup_protocols', 'followup_visits', 'budgets', 'budget_items', 'payments', 'audit_log'
  ] loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
  end loop;
end $$;

create policy clinics_read on clinics for select using (is_member(id));
create policy clinics_admin on clinics for update using (has_role(id, array['owner']::app_role[]));

create policy profiles_read on profiles for select using (
  id = auth.uid() or exists (
    select 1 from clinic_members a join clinic_members b on a.clinic_id = b.clinic_id
    where a.user_id = auth.uid() and b.user_id = profiles.id
  )
);
create policy profiles_self on profiles for update using (id = auth.uid());

create policy members_read on clinic_members for select using (is_member(clinic_id));
create policy members_admin on clinic_members for all
  using (has_role(clinic_id, array['owner']::app_role[]))
  with check (has_role(clinic_id, array['owner']::app_role[]));

-- Catálogos: todos leen, cirujano/owner editan
do $$
declare t text;
begin
  foreach t in array array['surgical_centers', 'lead_sources', 'procedures', 'checklist_templates', 'followup_protocols'] loop
    execute format('create policy %I_read on %I for select using (is_member(clinic_id))', t, t);
    execute format('create policy %I_write on %I for all using (is_surgeon(clinic_id)) with check (is_surgeon(clinic_id))', t, t);
  end loop;
end $$;

-- Datos administrativos del paciente: recepción y clínicos; contabilidad solo lee
create policy patients_read on patients for select using (is_member(clinic_id) and deleted_at is null);
create policy patients_insert on patients for insert with check (is_front_desk(clinic_id));
create policy patients_update on patients for update using (is_front_desk(clinic_id)) with check (is_front_desk(clinic_id));

create policy emergency_contacts_all on emergency_contacts for all using (is_front_desk(clinic_id)) with check (is_front_desk(clinic_id));
create policy comm_prefs_all on communication_preferences for all using (is_front_desk(clinic_id)) with check (is_front_desk(clinic_id));

-- Historia clínica y evolución: solo personal clínico; firma solo cirujano
create policy records_read on clinical_records for select using (is_clinical(clinic_id));
create policy records_write on clinical_records for insert with check (is_clinical(clinic_id));
create policy records_update on clinical_records for update using (is_surgeon(clinic_id));
create policy record_versions_read on clinical_record_versions for select using (is_clinical(clinic_id));
create policy record_versions_sign on clinical_record_versions for insert with check (is_surgeon(clinic_id) and signed_by = auth.uid());
create policy notes_read on clinical_notes for select using (is_clinical(clinic_id));
create policy notes_insert on clinical_notes for insert with check (is_clinical(clinic_id) and author_id = auth.uid());
create policy notes_void on clinical_notes for update using (is_surgeon(clinic_id));

-- Agenda: todos ven; recepción y clínicos gestionan
create policy appointments_read on appointments for select using (is_member(clinic_id));
create policy appointments_write on appointments for all using (is_front_desk(clinic_id)) with check (is_front_desk(clinic_id));
create policy blocks_read on schedule_blocks for select using (is_member(clinic_id));
create policy blocks_write on schedule_blocks for all using (is_front_desk(clinic_id)) with check (is_front_desk(clinic_id));

-- Cirugías: la secretaria ve fecha y sede (vía vista en Fase 4); clínicos gestionan
create policy surgeries_read on surgeries for select using (is_front_desk(clinic_id));
create policy surgeries_write on surgeries for all using (is_clinical(clinic_id)) with check (is_clinical(clinic_id));
create policy surgery_procedures_read on surgery_procedures for select using (is_front_desk(clinic_id));
create policy surgery_procedures_write on surgery_procedures for all using (is_clinical(clinic_id)) with check (is_clinical(clinic_id));
create policy surgery_team_all on surgery_team for all using (is_clinical(clinic_id)) with check (is_clinical(clinic_id));
create policy checklist_all on surgery_checklist_items for all using (is_clinical(clinic_id)) with check (is_clinical(clinic_id));

-- Fotos y consentimientos: solo personal clínico
create policy photo_consents_all on photo_consents for all using (is_clinical(clinic_id)) with check (is_clinical(clinic_id));
create policy photos_read on photos for select using (is_clinical(clinic_id));
create policy photos_insert on photos for insert with check (
  is_clinical(clinic_id) and exists (
    select 1 from photo_consents c
    where c.id = consent_id and c.patient_id = photos.patient_id and c.clinical_use and c.revoked_at is null
  )
);
create policy photos_void on photos for update using (is_surgeon(clinic_id));

-- Seguimiento
create policy followups_read on followup_visits for select using (is_front_desk(clinic_id));
create policy followups_write on followup_visits for all using (is_clinical(clinic_id)) with check (is_clinical(clinic_id));

-- Finanzas
create policy budgets_read on budgets for select using (is_member(clinic_id));
create policy budgets_write on budgets for all using (is_finance(clinic_id)) with check (
  is_finance(clinic_id) and (discount = 0 or is_surgeon(clinic_id))
);
create policy budget_items_read on budget_items for select using (is_member(clinic_id));
create policy budget_items_write on budget_items for all using (is_finance(clinic_id)) with check (is_finance(clinic_id));
create policy payments_read on payments for select using (is_member(clinic_id));
create policy payments_insert on payments for insert with check (is_finance(clinic_id) and recorded_by = auth.uid());
create policy payments_void on payments for update using (has_role(clinic_id, array['owner', 'surgeon', 'accounting']::app_role[]));

-- Auditoría: solo el owner lee; nadie escribe directamente (lo hacen los triggers)
create policy audit_read on audit_log for select using (has_role(clinic_id, array['owner']::app_role[]));

-- ---------- Storage: fotos clínicas privadas ----------
-- Ruta: {clinic_id}/{patient_id}/{uuid}.jpg  · Se sirven solo con URLs firmadas.
-- (Se ejecuta en Supabase, donde existe el esquema storage.)
-- insert into storage.buckets (id, name, public) values ('clinical-photos', 'clinical-photos', false);
-- create policy "fotos clinicas lectura" on storage.objects for select
--   using (bucket_id = 'clinical-photos' and is_clinical(((storage.foldername(name))[1])::uuid));
-- create policy "fotos clinicas carga" on storage.objects for insert
--   with check (bucket_id = 'clinical-photos' and is_clinical(((storage.foldername(name))[1])::uuid));
