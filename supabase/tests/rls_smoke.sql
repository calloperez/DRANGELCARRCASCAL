-- Prueba rápida de RLS sobre Postgres local (no usar en producción).
-- Requiere el stub de auth: ver supabase/tests/auth_stub.sql
\set ON_ERROR_STOP 0
create role app_user nologin;
grant usage on schema public, auth to app_user;
grant all on all tables in schema public to app_user;
grant select on auth.users to app_user;
grant execute on all functions in schema public, auth to app_user;

insert into auth.users values ('00000000-0000-0000-0000-00000000000a'),('00000000-0000-0000-0000-00000000000b'),('00000000-0000-0000-0000-00000000000c');
insert into clinics (id,name) values ('11111111-1111-1111-1111-111111111111','Consultorio Carrascal'),('22222222-2222-2222-2222-222222222222','Otra clinica');
insert into clinic_members values ('11111111-1111-1111-1111-111111111111','00000000-0000-0000-0000-00000000000a','surgeon'),
 ('11111111-1111-1111-1111-111111111111','00000000-0000-0000-0000-00000000000b','secretary'),
 ('22222222-2222-2222-2222-222222222222','00000000-0000-0000-0000-00000000000c','owner');
insert into patients (id,clinic_id,first_name,last_name,document_number,birth_date) values ('33333333-3333-3333-3333-333333333333','11111111-1111-1111-1111-111111111111','Paciente','Ficticio','123','1990-01-01');
insert into clinical_records (id,clinic_id,patient_id) values ('44444444-4444-4444-4444-444444444444','11111111-1111-1111-1111-111111111111','33333333-3333-3333-3333-333333333333');
insert into clinical_notes (clinic_id,patient_id,note,author_id) values ('11111111-1111-1111-1111-111111111111','33333333-3333-3333-3333-333333333333','nota demo','00000000-0000-0000-0000-00000000000a');

set role app_user;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select 'cirujano ve notas', count(*) from clinical_notes;
select 'cirujano ve pacientes', count(*) from patients;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select 'secretaria ve notas', count(*) from clinical_notes;
select 'secretaria ve pacientes', count(*) from patients;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';
select 'otra clinica ve pacientes', count(*) from patients;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
delete from clinical_notes;
reset role;
select 'filas en audit_log', count(*) from audit_log;
