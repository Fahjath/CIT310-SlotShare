// Generated from migrated PostgreSQL 18 catalog. SQL migrations own constraints, indexes and grants.
// Do not use ORM push or database generation from these mappings.
import { sql } from "drizzle-orm";
import { bigint, boolean, date, integer, jsonb, numeric, pgSchema, primaryKey, smallint, text, time, timestamp, uuid } from "drizzle-orm/pg-core";
const schema = pgSchema("slotshare");

export const accounts = schema.table("accounts", {
  accountId: uuid("account_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  email: text("email").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull(),
  staffLocale: text("staff_locale"),
  active: boolean("active").default(sql.raw("true")).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).default(sql.raw("now()")).notNull(),
  evaluationAllowed: boolean("evaluation_allowed").default(sql.raw("false")).notNull(),
});

export const appointmentReviews = schema.table("appointment_reviews", {
  reviewId: uuid("review_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  appointmentId: uuid("appointment_id").notNull(),
  exceptionId: uuid("exception_id"),
  reasonCode: text("reason_code").notNull(),
  openedAt: timestamp("opened_at", { withTimezone: true, mode: "date" }).default(sql.raw("now()")).notNull(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true, mode: "date" }),
  resolvedBy: uuid("resolved_by"),
  resolutionCode: text("resolution_code"),
});

export const appointmentStateEvents = schema.table("appointment_state_events", {
  stateEventId: uuid("state_event_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  appointmentId: uuid("appointment_id").notNull(),
  fromState: text("from_state"),
  toState: text("to_state").notNull(),
  reasonCode: text("reason_code"),
  actorAccountId: uuid("actor_account_id"),
  occurredAt: timestamp("occurred_at", { withTimezone: true, mode: "date" }).default(sql.raw("clock_timestamp()")).notNull(),
  correlationId: uuid("correlation_id").notNull(),
});

export const appointments = schema.table("appointments", {
  appointmentId: uuid("appointment_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  patientId: uuid("patient_id").notNull(),
  serviceId: uuid("service_id").notNull(),
  doctorId: uuid("doctor_id").notNull(),
  policyVersionId: uuid("policy_version_id").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true, mode: "date" }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true, mode: "date" }).notNull(),
  status: text("status").notNull(),
  attendanceConfirmation: text("attendance_confirmation").default(sql.raw("'UNCONFIRMED'::text")).notNull(),
  reviewRequired: boolean("review_required").default(sql.raw("false")).notNull(),
  reviewReasonCode: text("review_reason_code"),
  replacesAppointmentId: uuid("replaces_appointment_id"),
  bookedByAccountId: uuid("booked_by_account_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).default(sql.raw("now()")).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).default(sql.raw("now()")).notNull(),
});

export const auditEvents = schema.table("audit_events", {
  auditId: uuid("audit_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  actorAccountId: uuid("actor_account_id"),
  actionCode: text("action_code").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: uuid("entity_id"),
  correlationId: uuid("correlation_id").notNull(),
  detail: jsonb("detail").default(sql.raw("'{}'::jsonb")).notNull(),
  occurredAt: timestamp("occurred_at", { withTimezone: true, mode: "date" }).default(sql.raw("clock_timestamp()")).notNull(),
});

export const availabilityExceptions = schema.table("availability_exceptions", {
  exceptionId: uuid("exception_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  unitId: uuid("unit_id").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true, mode: "date" }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true, mode: "date" }).notNull(),
  reasonCode: text("reason_code").notNull(),
  state: text("state").notNull(),
  requestedBy: uuid("requested_by"),
  decidedBy: uuid("decided_by"),
  decisionAt: timestamp("decision_at", { withTimezone: true, mode: "date" }),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).default(sql.raw("now()")).notNull(),
});

export const availabilityRules = schema.table("availability_rules", {
  ruleId: uuid("rule_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  unitId: uuid("unit_id").notNull(),
  clinicId: uuid("clinic_id"),
  weekday: smallint("weekday").notNull(),
  localStart: time("local_start").notNull(),
  localEnd: time("local_end").notNull(),
  validFrom: date("valid_from").notNull(),
  validTo: date("valid_to"),
  active: boolean("active").default(sql.raw("true")).notNull(),
});

export const capacityUnits = schema.table("capacity_units", {
  unitId: uuid("unit_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  kind: text("kind").notNull(),
  patientId: uuid("patient_id"),
  doctorId: uuid("doctor_id"),
  clinicId: uuid("clinic_id"),
  resourceType: text("resource_type"),
  label: text("label"),
  active: boolean("active").default(sql.raw("true")).notNull(),
});

export const clinics = schema.table("clinics", {
  clinicId: uuid("clinic_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  hospitalId: uuid("hospital_id").notNull(),
  code: text("code").notNull(),
  nameEn: text("name_en").notNull(),
  nameTa: text("name_ta"),
  active: boolean("active").default(sql.raw("true")).notNull(),
});

export const consultationServices = schema.table("consultation_services", {
  serviceId: uuid("service_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  specialtyId: uuid("specialty_id").notNull(),
  code: text("code").notNull(),
  nameEn: text("name_en").notNull(),
  nameTa: text("name_ta"),
  durationMinutes: integer("duration_minutes").notNull(),
  minimumNoticeMinutes: integer("minimum_notice_minutes").notNull(),
  eligibilityConfig: jsonb("eligibility_config").default(sql.raw("'{}'::jsonb")).notNull(),
  active: boolean("active").default(sql.raw("true")).notNull(),
});

export const consumerReceipts = schema.table("consumer_receipts", {
  consumerName: text("consumer_name").notNull(),
  eventId: uuid("event_id").notNull(),
  processedAt: timestamp("processed_at", { withTimezone: true, mode: "date" }).default(sql.raw("now()")).notNull(),
}, t => [primaryKey({ columns: [t.consumerName, t.eventId] })]);

export const doctorServices = schema.table("doctor_services", {
  doctorId: uuid("doctor_id").notNull(),
  serviceId: uuid("service_id").notNull(),
  active: boolean("active").default(sql.raw("true")).notNull(),
}, t => [primaryKey({ columns: [t.doctorId, t.serviceId] })]);

export const doctors = schema.table("doctors", {
  doctorId: uuid("doctor_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  accountId: uuid("account_id"),
  displayName: text("display_name").notNull(),
  active: boolean("active").default(sql.raw("true")).notNull(),
});

export const hospitals = schema.table("hospitals", {
  hospitalId: uuid("hospital_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  nameEn: text("name_en").notNull(),
  nameTa: text("name_ta"),
  timezoneName: text("timezone_name").notNull(),
  active: boolean("active").default(sql.raw("true")).notNull(),
});

export const idempotencyKeys = schema.table("idempotency_keys", {
  accountId: uuid("account_id").notNull(),
  operationCode: text("operation_code").notNull(),
  requestKey: text("request_key").notNull(),
  requestHash: text("request_hash").notNull(),
  responseCode: integer("response_code"),
  resultEntityId: uuid("result_entity_id"),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).default(sql.raw("now()")).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
}, t => [primaryKey({ columns: [t.accountId, t.operationCode, t.requestKey] })]);

export const localizationDiagnostics = schema.table("localization_diagnostics", {
  diagnosticId: uuid("diagnostic_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  translationKey: text("translation_key").notNull(),
  requestedLocale: text("requested_locale"),
  moduleCode: text("module_code").notNull(),
  fallbackLocale: text("fallback_locale").default(sql.raw("'en'::text")).notNull(),
  resultCode: text("result_code").notNull(),
  correlationId: uuid("correlation_id"),
  occurredAt: timestamp("occurred_at", { withTimezone: true, mode: "date" }).default(sql.raw("clock_timestamp()")).notNull(),
});

export const matchingDecisions = schema.table("matching_decisions", {
  matchingRunId: uuid("matching_run_id").notNull(),
  entryId: uuid("entry_id").notNull(),
  eligible: boolean("eligible").notNull(),
  reasonCodes: jsonb("reason_codes").notNull(),
  priorityBand: integer("priority_band"),
  waitingScore: numeric("waiting_score"),
  preferenceScore: numeric("preference_score"),
  totalScore: numeric("total_score"),
  rankNo: integer("rank_no"),
}, t => [primaryKey({ columns: [t.matchingRunId, t.entryId] })]);

export const matchingRuns = schema.table("matching_runs", {
  matchingRunId: uuid("matching_run_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  opportunityId: uuid("opportunity_id").notNull(),
  policyVersionId: uuid("policy_version_id").notNull(),
  strategy: text("strategy").notNull(),
  strategyVersion: text("strategy_version").notNull(),
  decidedAt: timestamp("decided_at", { withTimezone: true, mode: "date" }).notNull(),
});

export const notificationAttempts = schema.table("notification_attempts", {
  attemptId: uuid("attempt_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  notificationId: uuid("notification_id").notNull(),
  attemptNo: integer("attempt_no").notNull(),
  attemptedAt: timestamp("attempted_at", { withTimezone: true, mode: "date" }).default(sql.raw("now()")).notNull(),
  resultCode: text("result_code").notNull(),
  providerReference: text("provider_reference"),
  nextRetryAt: timestamp("next_retry_at", { withTimezone: true, mode: "date" }),
});

export const notifications = schema.table("notifications", {
  notificationId: uuid("notification_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  eventId: uuid("event_id").notNull(),
  patientId: uuid("patient_id"),
  accountId: uuid("account_id"),
  recipientKey: text("recipient_key").generatedAlwaysAs(sql.raw("\nCASE\n    WHEN (patient_id IS NOT NULL) THEN ('P:'::text || (patient_id)::text)\n    ELSE ('A:'::text || (account_id)::text)\nEND")),
  channel: text("channel").notNull(),
  templateKey: text("template_key").notNull(),
  templateVersion: text("template_version").notNull(),
  resolvedLocale: text("resolved_locale").notNull(),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  deliveryAddress: text("delivery_address"),
  status: text("status").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).default(sql.raw("now()")).notNull(),
  readAt: timestamp("read_at", { withTimezone: true, mode: "date" }),
});

export const offers = schema.table("offers", {
  offerId: uuid("offer_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  opportunityId: uuid("opportunity_id").notNull(),
  matchingRunId: uuid("matching_run_id").notNull(),
  entryId: uuid("entry_id").notNull(),
  patientId: uuid("patient_id").notNull(),
  doctorId: uuid("doctor_id").notNull(),
  serviceId: uuid("service_id").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true, mode: "date" }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true, mode: "date" }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
  status: text("status").notNull(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true, mode: "date" }),
  acceptedAppointmentId: uuid("accepted_appointment_id"),
  responseActorId: uuid("response_actor_id"),
  responseConsentEventId: uuid("response_consent_event_id"),
});

export const outboxEvents = schema.table("outbox_events", {
  eventId: uuid("event_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  eventType: text("event_type").notNull(),
  logicalKey: text("logical_key").notNull(),
  aggregateId: uuid("aggregate_id").notNull(),
  payload: jsonb("payload").notNull(),
  correlationId: uuid("correlation_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).default(sql.raw("now()")).notNull(),
  publishedAt: timestamp("published_at", { withTimezone: true, mode: "date" }),
  nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true, mode: "date" }).default(sql.raw("now()")).notNull(),
  attemptCount: integer("attempt_count").default(sql.raw("0")).notNull(),
});

export const passwordResetTokens = schema.table("password_reset_tokens", {
  resetId: uuid("reset_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  accountId: uuid("account_id").notNull(),
  tokenHash: text("token_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
  consumedAt: timestamp("consumed_at", { withTimezone: true, mode: "date" }),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).default(sql.raw("now()")).notNull(),
});

export const patientConsentEvents = schema.table("patient_consent_events", {
  consentEventId: uuid("consent_event_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  patientId: uuid("patient_id").notNull(),
  purpose: text("purpose").notNull(),
  granted: boolean("granted").notNull(),
  recordedByAccountId: uuid("recorded_by_account_id").notNull(),
  occurredAt: timestamp("occurred_at", { withTimezone: true, mode: "date" }).default(sql.raw("clock_timestamp()")).notNull(),
  evidenceRef: text("evidence_ref"),
  offerId: uuid("offer_id"),
  consentOrder: bigint("consent_order", { mode: "bigint" }).generatedAlwaysAsIdentity({ cache: 1 }).notNull(),
});

export const patients = schema.table("patients", {
  patientId: uuid("patient_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  accountId: uuid("account_id"),
  displayName: text("display_name").notNull(),
  contactEmail: text("contact_email"),
  contactPhone: text("contact_phone"),
  effectiveLocale: text("effective_locale").default(sql.raw("'en'::text")).notNull(),
  emailEnabled: boolean("email_enabled").default(sql.raw("true")).notNull(),
  inAppEnabled: boolean("in_app_enabled").default(sql.raw("true")).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).default(sql.raw("now()")).notNull(),
  active: boolean("active").default(sql.raw("true")).notNull(),
});

export const policyVersions = schema.table("policy_versions", {
  policyVersionId: uuid("policy_version_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  hospitalId: uuid("hospital_id").notNull(),
  versionNo: integer("version_no").notNull(),
  config: jsonb("config").notNull(),
  effectiveAt: timestamp("effective_at", { withTimezone: true, mode: "date" }).notNull(),
  createdBy: uuid("created_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).default(sql.raw("now()")).notNull(),
});

export const recoveryEventReadModel = schema.view("recovery_event_read_model", {
  releaseEventId: uuid("release_event_id"),
  appointmentId: uuid("appointment_id"),
  releasedAt: timestamp("released_at", { withTimezone: true, mode: "date" }),
  eligibleAtRelease: boolean("eligible_at_release"),
  opportunityId: uuid("opportunity_id"),
  status: text("status"),
  outcome: text("outcome"),
  closedAt: timestamp("closed_at", { withTimezone: true, mode: "date" }),
  filledAppointmentId: uuid("filled_appointment_id"),
  filledAt: timestamp("filled_at", { withTimezone: true, mode: "date" }),
}).existing();

export const recoveryOpportunities = schema.table("recovery_opportunities", {
  opportunityId: uuid("opportunity_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  releaseEventId: uuid("release_event_id").notNull(),
  parentOpportunityId: uuid("parent_opportunity_id"),
  policyVersionId: uuid("policy_version_id").notNull(),
  status: text("status").notNull(),
  outcome: text("outcome"),
  openedAt: timestamp("opened_at", { withTimezone: true, mode: "date" }).default(sql.raw("now()")).notNull(),
  closedAt: timestamp("closed_at", { withTimezone: true, mode: "date" }),
  filledAt: timestamp("filled_at", { withTimezone: true, mode: "date" }),
  filledAppointmentId: uuid("filled_appointment_id"),
});

export const releaseEvents = schema.table("release_events", {
  releaseEventId: uuid("release_event_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  appointmentId: uuid("appointment_id").notNull(),
  reasonCode: text("reason_code").notNull(),
  releasedAt: timestamp("released_at", { withTimezone: true, mode: "date" }).default(sql.raw("clock_timestamp()")).notNull(),
  originalStartsAt: timestamp("original_starts_at", { withTimezone: true, mode: "date" }).notNull(),
  originalEndsAt: timestamp("original_ends_at", { withTimezone: true, mode: "date" }).notNull(),
  eligibleAtRelease: boolean("eligible_at_release").notNull(),
  eligibilityReasonCode: text("eligibility_reason_code").notNull(),
  correlationId: uuid("correlation_id").notNull(),
});

export const releasedCapacity = schema.table("released_capacity", {
  releaseEventId: uuid("release_event_id").notNull(),
  unitId: uuid("unit_id").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true, mode: "date" }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true, mode: "date" }).notNull(),
}, t => [primaryKey({ columns: [t.releaseEventId, t.unitId] })]);

export const reservations = schema.table("reservations", {
  reservationId: uuid("reservation_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  unitId: uuid("unit_id").notNull(),
  appointmentId: uuid("appointment_id"),
  offerId: uuid("offer_id"),
  startsAt: timestamp("starts_at", { withTimezone: true, mode: "date" }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true, mode: "date" }).notNull(),
  status: text("status").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).default(sql.raw("now()")).notNull(),
  finalizedAt: timestamp("finalized_at", { withTimezone: true, mode: "date" }),
});

export const serviceResourceRequirements = schema.table("service_resource_requirements", {
  serviceId: uuid("service_id").notNull(),
  resourceKind: text("resource_kind").notNull(),
  resourceType: text("resource_type").notNull(),
  quantity: integer("quantity").notNull(),
  bufferBeforeMinutes: integer("buffer_before_minutes").default(sql.raw("0")).notNull(),
  bufferAfterMinutes: integer("buffer_after_minutes").default(sql.raw("0")).notNull(),
}, t => [primaryKey({ columns: [t.serviceId, t.resourceKind, t.resourceType] })]);

export const sessions = schema.table("sessions", {
  sessionId: uuid("session_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  accountId: uuid("account_id").notNull(),
  tokenHash: text("token_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).default(sql.raw("now()")).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
  revokedAt: timestamp("revoked_at", { withTimezone: true, mode: "date" }),
});

export const specialties = schema.table("specialties", {
  specialtyId: uuid("specialty_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  clinicId: uuid("clinic_id").notNull(),
  code: text("code").notNull(),
  nameEn: text("name_en").notNull(),
  nameTa: text("name_ta"),
  active: boolean("active").default(sql.raw("true")).notNull(),
});

export const waitlistEntries = schema.table("waitlist_entries", {
  entryId: uuid("entry_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  patientId: uuid("patient_id").notNull(),
  serviceId: uuid("service_id").notNull(),
  consentEventId: uuid("consent_event_id").notNull(),
  originalAppointmentId: uuid("original_appointment_id"),
  requiredDoctorId: uuid("required_doctor_id"),
  preferredDoctorId: uuid("preferred_doctor_id"),
  allowAlternativeDoctor: boolean("allow_alternative_doctor").default(sql.raw("false")).notNull(),
  acceptableFrom: timestamp("acceptable_from", { withTimezone: true, mode: "date" }).notNull(),
  acceptableUntil: timestamp("acceptable_until", { withTimezone: true, mode: "date" }).notNull(),
  minNoticeMinutes: integer("min_notice_minutes").notNull(),
  registeredAt: timestamp("registered_at", { withTimezone: true, mode: "date" }).default(sql.raw("clock_timestamp()")).notNull(),
  status: text("status").notNull(),
});

export const waitlistTimeWindows = schema.table("waitlist_time_windows", {
  windowId: uuid("window_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  entryId: uuid("entry_id").notNull(),
  kind: text("kind").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true, mode: "date" }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true, mode: "date" }).notNull(),
});
