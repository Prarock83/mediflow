# MediFlow API

The MediFlow backend is a JSON API served by Express. Authenticated routes expect the JWT in an `httpOnly` cookie named `token`. Send `credentials: "include"` from the browser. The token is not returned in the login JSON body.

## Conventions

| Item | Value |
| --- | --- |
| Base URL | `http://localhost:5001/api` unless `PORT` is changed |
| Content type | `application/json` |
| Auth cookie | `token`, path `/`, `httpOnly`, 1 hour. `Secure` is set in production or when `COOKIE_SAME_SITE=none`. |
| Roles | `PATIENT`, `DOCTOR`, `ADMIN` |
| Success envelope | `{ "status": "success", "message"?: string, "data"?: unknown, "pagination"?: object }` |
| Error envelope | `{ "status": "error", "message": string }` |
| Validation | Zod. Invalid input returns `400` with the validation message. |
| Unknown routes | `404` from the central not-found handler. |
| Server errors | `500` with message `Internal server error`. Details stay in the server log. |

Login and registration are limited to 20 requests per 15 minutes per client (`100` while `NODE_ENV=test`). The limiter responds with `429` and `{ "status": "error", "message": "Too many authentication attempts. Please try again later." }`.

List endpoints that accept `page` and `limit` use 1-based pages. `limit` cannot exceed 100.

## Health

No authentication.

| Method | Path | Success |
| --- | --- | --- |
| `GET` | `/api/health` | `200` `{ "status": "ok", "message": "MediFlow API is running" }` |
| `GET` | `/api/health/db` | `200` `{ "status": "ok", "database": "connected" }`, or `503` when PostgreSQL is unreachable |

```bash
curl -i http://localhost:5001/api/health
curl -i http://localhost:5001/api/health/db
```

## Authentication

| Method | Path | Auth | Body | Result |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | `name` (min 2), `email`, `password` (min 8), optional `role` (`"PATIENT"` only) | `201` and the new `PATIENT` user (`id`, `name`, `email`, `role`). Does not set a cookie. |
| `POST` | `/api/auth/login` | Public | `email`, `password` | `200`, sets the `token` cookie, returns `{ data: { user } }` |
| `POST` | `/api/auth/logout` | Public | — | `200` and clears the cookie |
| `GET` | `/api/auth/me` | Any role | — | `200` `{ data: { id, role } }` |

```bash
curl -i -c cookies.txt -X POST http://localhost:5001/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"patient@example.com","password":"password123"}'

curl -i -b cookies.txt http://localhost:5001/api/auth/me
```

## Patient profile

All routes require a `PATIENT` session.

| Method | Path | Body |
| --- | --- | --- |
| `POST` | `/api/patients/profile` | `dateOfBirth`, `gender`, `bloodGroup`, `address`, `emergencyContact` |
| `GET` | `/api/patients/me` | — |
| `PUT` | `/api/patients/me` | Same fields as create. Omitted fields stay unchanged. |

## Doctor directory and availability

| Method | Path | Role | Input |
| --- | --- | --- | --- |
| `GET` | `/api/doctors` | `PATIENT` | Query: `page`, `limit`, `search`, `specializationId`, `minExperience`, `maxFee` or `maxConsultationFee`, `sort` / `sortBy` |
| `GET` | `/api/doctors/:id` | `PATIENT` | Doctor UUID |
| `GET` | `/api/doctors/:doctorId/slots` | `PATIENT` | Query: `date` |
| `POST` | `/api/doctors/profile` | `DOCTOR` | `licenseNumber`, `specializationId`, `experienceYears`, `bio`, `consultationFee` |
| `GET` | `/api/doctors/me` | `DOCTOR` | — |
| `PUT` | `/api/doctors/me` | `DOCTOR` | Profile fields to update |
| `POST` | `/api/doctors/availability` | `DOCTOR` | `dayOfWeek`, `startTime`, `endTime`, `slotDuration`, `isAvailable` |
| `GET` | `/api/doctors/availability` | `DOCTOR` | — |
| `PUT` | `/api/doctors/availability/:id` | `DOCTOR` | Availability fields |
| `DELETE` | `/api/doctors/availability/:id` | `DOCTOR` | — |

`startTime` must be earlier than `endTime`. Slot generation uses the doctor's weekly availability and existing appointments. The `Appointment` table enforces `@@unique([doctorId, startTime])`, so a taken slot cannot be booked twice.

## Appointments

Patient routes:

| Method | Path | Body / query |
| --- | --- | --- |
| `POST` | `/api/appointments` | `doctorId`, `appointmentDate`, `startTime`, `endTime`, optional `reason`. All times are ISO dates. `startTime` must be earlier than `endTime`. A conflicting slot returns `409`. |
| `GET` | `/api/appointments/my` | Appointments for the signed-in patient |

Doctor routes, mounted at `/api/doctors/appointments`:

| Method | Path | Input |
| --- | --- | --- |
| `GET` | `/api/doctors/appointments` | Query: `status`, `date` |
| `GET` | `/api/doctors/appointments/:id` | Appointment UUID |
| `PATCH` | `/api/doctors/appointments/:id/status` | `{ "status": "PENDING" \| "CONFIRMED" \| "COMPLETED" \| "CANCELLED" \| "NO_SHOW" }` |

## Consultations, records, prescriptions, documents

Consultations require a session. Listing and reading are for `PATIENT` or `DOCTOR`. Creating is `DOCTOR` only.

| Method | Path | Role | Body |
| --- | --- | --- | --- |
| `GET` | `/api/consultations/my` | Patient or doctor | — |
| `GET` | `/api/consultations/:id` | Authenticated | — |
| `POST` | `/api/consultations` | Doctor | `appointmentId`, `diagnosis`, `notes`, `symptoms` |

Medical records follow the same split.

| Method | Path | Role | Body |
| --- | --- | --- | --- |
| `GET` | `/api/medical-records/my` | Patient or doctor | — |
| `GET` | `/api/medical-records/:id` | Authenticated | — |
| `POST` | `/api/medical-records` | Doctor | `appointmentId` or `patientId`, `title`, `description`, optional `recordDate` |
| `PUT` | `/api/medical-records/:id` | Doctor | `title`, `description`, optional `recordDate` |

Prescriptions:

| Method | Path | Role | Body |
| --- | --- | --- | --- |
| `GET` | `/api/prescriptions/my` | Patient or doctor | — |
| `GET` | `/api/prescriptions/:id` | Authenticated | — |
| `POST` | `/api/prescriptions` | Doctor | `consultationId`, optional `instructions`, `items[]` of `medicationName`, `dosage`, `frequency`, `duration` |

Documents are stored as metadata (`fileName`, `fileUrl`, `fileType`, `fileSize`) linked to a medical record. Both patient and doctor sessions can call these routes. The API does not accept multipart uploads. The client uploads the file elsewhere and sends the resulting URL.

| Method | Path | Body |
| --- | --- | --- |
| `GET` | `/api/documents/medical-record/:medicalRecordId` | — |
| `GET` | `/api/documents/:id` | — |
| `POST` | `/api/documents` | `medicalRecordId`, `fileName`, `fileUrl`, `fileType`, `fileSize` |
| `DELETE` | `/api/documents/:id` | — |

## Notifications

Any signed-in role.

| Method | Path | Result |
| --- | --- | --- |
| `GET` | `/api/notifications/my` | Notifications for the current user |
| `PATCH` | `/api/notifications/:id/read` | Marks one notification read |
| `DELETE` | `/api/notifications/:id` | Deletes one notification |

## Administration

Every `/api/admin/*` route requires an `ADMIN` session.

Users:

| Method | Path | Query |
| --- | --- | --- |
| `GET` | `/api/admin/users` | `page`, `limit`, `role`, `search` |
| `GET` | `/api/admin/users/:id` | — |

Doctors:

| Method | Path | Input |
| --- | --- | --- |
| `GET` | `/api/admin/doctors` | `page`, `limit`, `specializationId`, `search` |
| `GET` | `/api/admin/doctors/:id` | — |
| `PATCH` | `/api/admin/doctors/:id/status` | `{ "isActive": boolean }` |

Patients:

| Method | Path | Input |
| --- | --- | --- |
| `GET` | `/api/admin/patients` | `page`, `limit`, `search`, `gender`, `bloodGroup` |
| `GET` | `/api/admin/patients/:id` | — |
| `PATCH` | `/api/admin/patients/:id/status` | `{ "isActive": boolean }` |

Appointments:

| Method | Path | Input |
| --- | --- | --- |
| `GET` | `/api/admin/appointments` | `page`, `limit`, `status`, `doctorId`, `patientId`, `dateFrom`, `dateTo`, `search` |
| `GET` | `/api/admin/appointments/:id` | — |
| `PATCH` | `/api/admin/appointments/:id/status` | `{ "status": AppointmentStatus }` |

Audit logs are append-only through the service layer. The HTTP API exposes reads:

| Method | Path | Query |
| --- | --- | --- |
| `GET` | `/api/admin/audit-logs` | `page`, `limit`, `userId`, `action`, `entity`, `entityId`, `dateFrom`, `dateTo` |
| `GET` | `/api/admin/audit-logs/:id` | — |

Workflows that create users, appointments, prescriptions, and records write audit rows. Those writes are not a public endpoint.
