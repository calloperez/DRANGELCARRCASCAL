-- Reservas en línea: solicitudes de cita hechas por pacientes desde /reservar
create type booking_status as enum ('pendiente', 'confirmada', 'rechazada');

create table booking_requests (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics,
  type appointment_type not null,
  starts_at timestamptz not null,
  first_name text not null,
  last_name text not null,
  document_type doc_type not null,
  document_number text not null,
  phone text not null,
  email text not null,
  procedure_interest text,
  notes text,
  data_consent_at timestamptz not null,          -- autorización Ley 1581
  status booking_status not null default 'pendiente',
  appointment_id uuid references appointments,   -- se crea al confirmar
  reviewed_by uuid references auth.users,
  created_at timestamptz not null default now()
);
create index booking_requests_pending_idx on booking_requests (clinic_id, status, starts_at);

alter table booking_requests enable row level security;
alter table booking_requests force row level security;

-- El público no lee ni escribe directamente: la página /reservar inserta desde el servidor
-- (Route Handler con validación, límite de solicitudes y verificación anti-spam).
create policy booking_read on booking_requests for select using (is_front_desk(clinic_id));
create policy booking_review on booking_requests for update using (is_front_desk(clinic_id)) with check (is_front_desk(clinic_id));

create trigger booking_requests_audit after insert or update or delete on booking_requests
  for each row execute function audit_trigger();
