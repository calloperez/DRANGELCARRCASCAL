# Plastic Surgery Pro

Sistema de gestión clínica y administrativa para el consultorio del **Dr. Ángel Carrascal** (cirugía plástica, Colombia).

> Todos los datos de este repositorio son **ficticios**. No se usan datos reales de pacientes en demos ni pruebas.

## Estado

| Fase | Alcance | Estado |
| --- | --- | --- |
| 1 | Diseño visual (tema de marca), 13 módulos con datos sintéticos, reservas en línea, esquema SQL con RLS | ✅ |
| 2 | Autenticación (Supabase Auth + MFA), usuarios y roles | Pendiente |
| 3 | Pacientes e historias clínicas | Pendiente |
| 4 | Agenda y cirugías | Pendiente |
| 5 | Fotografías clínicas y seguimiento postoperatorio | Pendiente |
| 6 | Presupuestos y finanzas | Pendiente |
| 7 | CRM, notificaciones y reportes | Pendiente |
| 8 | Seguridad, pruebas y optimización | Pendiente |

## Stack

Next.js 15 (App Router) · TypeScript · Tailwind CSS 4 · Supabase (PostgreSQL, Auth, Storage) · Recharts · Zod.

## Desarrollo

```bash
npm install
npm run dev        # http://localhost:3000
```

En la Fase 1 la app funciona sin Supabase: `src/lib/demo/data.ts` genera pacientes ficticios con semilla fija.

## Reservas en línea

Los pacientes solicitan cita en `/reservar` (tipo de consulta, día y hora libres, datos y autorización Ley 1581). El consultorio las confirma o rechaza en **Agenda → Solicitudes en línea**. En la demostración las solicitudes se guardan en el navegador; con Supabase se guardan en `booking_requests`.

## Uso clínico (historia, consentimientos y fotos)

- **Nuevo paciente** → expediente con historia clínica de cirugía plástica versionada (firma por versión, motivo de cambio, evolución con anulación), consentimientos por procedimiento con firma en pantalla y huella SHA-256, y fotografías (cámara o archivo, etapa, vista, comparador antes/después, exportación).
- Mientras no se conecte Supabase, estos datos se guardan en el navegador del dispositivo (IndexedDB, `src/lib/store/db.ts`). Use **Configuración → Copia de seguridad** con frecuencia. Para varios dispositivos y respaldo automático, conectar Supabase.

## Estructura

```
src/app/(auth)/login        Inicio de sesión
src/app/(app)/...           13 módulos del menú lateral
src/components/layout       Barra lateral, buscador global (Ctrl+K), cierre por inactividad
src/components/ui           Sistema de diseño (tarjetas, KPI, badges, botones)
src/lib/demo                Datos sintéticos (se reemplazan por Supabase en Fases 2-3)
src/lib/dashboard           Cálculo de indicadores
supabase/migrations         Esquema, triggers de auditoría y políticas RLS
supabase/tests              Prueba de RLS sobre Postgres local
```

## Seguridad (resumen)

- RLS en todas las tablas; acceso por clínica y por rol (owner, cirujano, asistente, secretaria, contabilidad).
- Historia clínica versionada e inmutable; notas, fotos, controles y pagos no se borran (se anulan con motivo).
- `audit_log` de solo inserción con triggers en tablas sensibles.
- Fotos en bucket privado `clinical-photos`, servidas con URLs firmadas.
- Cierre de sesión por inactividad (15 min por defecto).

Marco normativo de referencia (a validar con asesor legal): Ley 1581 de 2012, Resolución 1995 de 1999, Ley 2015 de 2020, Resolución 866 de 2021.
