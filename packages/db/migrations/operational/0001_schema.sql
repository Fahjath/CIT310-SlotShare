-- Versioned from the approved design reference; transaction owned by the migration runner.
-- SlotShare database design reference, v1.1 integrated; SRS v1.1
-- Target: PostgreSQL 18 UTF-8 database; run only in an empty dedicated operational dev database.
-- This DDL is a design reference, NOT a production migration or tested deployment.
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE SCHEMA slotshare;
SET LOCAL search_path TO slotshare, public;

-- M01 Identity. Patient locale lives only on patient, not on linked account.
CREATE TABLE accounts (
 account_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 email text NOT NULL, password_hash text NOT NULL,
 role text NOT NULL CHECK (role IN ('PATIENT','DOCTOR','RECEPTIONIST','HOSPITAL_ADMIN','SYSTEM_ADMIN')),
 staff_locale text CHECK (staff_locale IN ('en','ta')),
 active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(),
 evaluation_allowed boolean NOT NULL DEFAULT false,
 CONSTRAINT evaluation_role_only CHECK (NOT evaluation_allowed OR role = 'SYSTEM_ADMIN'),
 CHECK ((role='PATIENT' AND staff_locale IS NULL) OR (role<>'PATIENT' AND staff_locale IS NOT NULL))
);
CREATE UNIQUE INDEX accounts_email_uq ON accounts(lower(email));
CREATE TABLE sessions (
 session_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 account_id uuid NOT NULL REFERENCES accounts,
 token_hash text NOT NULL UNIQUE, created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL, revoked_at timestamptz,
 CHECK(expires_at>created_at)
);
CREATE TABLE password_reset_tokens (
 reset_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), account_id uuid NOT NULL REFERENCES accounts,
 token_hash text NOT NULL UNIQUE, expires_at timestamptz NOT NULL,
 consumed_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(),
 CHECK(expires_at>created_at)
);

-- M02 Catalog. Both display labels required for the seeded/managed mandatory catalogue.
CREATE TABLE hospitals (
 hospital_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name_en text NOT NULL CHECK(length(trim(name_en))>0),
 name_ta text CHECK(length(trim(name_ta))>0), timezone_name text NOT NULL,
 active boolean NOT NULL DEFAULT true
);
-- Product boundary: exactly one active hospital for this demonstrator.
CREATE UNIQUE INDEX one_active_hospital ON hospitals ((1)) WHERE active;
CREATE TABLE clinics (
 clinic_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), hospital_id uuid NOT NULL REFERENCES hospitals,
 code text NOT NULL, name_en text NOT NULL CHECK(length(trim(name_en))>0),
 name_ta text CHECK(length(trim(name_ta))>0), active boolean NOT NULL DEFAULT true,
 UNIQUE(hospital_id,code)
);
CREATE TABLE specialties (
 specialty_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), clinic_id uuid NOT NULL REFERENCES clinics,
 code text NOT NULL, name_en text NOT NULL CHECK(length(trim(name_en))>0),
 name_ta text CHECK(length(trim(name_ta))>0), active boolean NOT NULL DEFAULT true,
 UNIQUE(clinic_id,code)
);
CREATE TABLE consultation_services (
 service_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), specialty_id uuid NOT NULL REFERENCES specialties,
 code text NOT NULL, name_en text NOT NULL CHECK(length(trim(name_en))>0),
 name_ta text CHECK(length(trim(name_ta))>0),
 duration_minutes integer NOT NULL CHECK(duration_minutes>0),
 minimum_notice_minutes integer NOT NULL CHECK(minimum_notice_minutes>=0),
 eligibility_config jsonb NOT NULL DEFAULT '{}', active boolean NOT NULL DEFAULT true,
 UNIQUE(specialty_id,code)
);
CREATE TABLE doctors (
 doctor_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), account_id uuid UNIQUE REFERENCES accounts,
 display_name text NOT NULL, active boolean NOT NULL DEFAULT true
);
CREATE TABLE doctor_services (
 doctor_id uuid NOT NULL REFERENCES doctors, service_id uuid NOT NULL REFERENCES consultation_services,
 active boolean NOT NULL DEFAULT true, PRIMARY KEY(doctor_id,service_id)
);

-- M03 Patient records, preference and consent. Assisted registration needs no online account.
CREATE TABLE patients (
 patient_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), account_id uuid UNIQUE REFERENCES accounts,
 display_name text NOT NULL, contact_email text, contact_phone text,
 effective_locale text NOT NULL DEFAULT 'en' CHECK(effective_locale IN ('en','ta')),
 email_enabled boolean NOT NULL DEFAULT true, in_app_enabled boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(), active boolean NOT NULL DEFAULT true
);
CREATE TABLE patient_consent_events (
 consent_event_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), patient_id uuid NOT NULL REFERENCES patients,
 purpose text NOT NULL CHECK(purpose IN ('WAITLIST_PARTICIPATION','STAFF_ASSISTED_OFFER_RESPONSE')),
 granted boolean NOT NULL, recorded_by_account_id uuid NOT NULL REFERENCES accounts,
 occurred_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 evidence_ref text, offer_id uuid,
 consent_order bigint GENERATED ALWAYS AS IDENTITY (CACHE 1) UNIQUE,
 UNIQUE(consent_event_id,patient_id),
 CONSTRAINT consent_event_offer_patient_uq UNIQUE(consent_event_id,offer_id,patient_id),
 CONSTRAINT consent_purpose_offer_check CHECK (
   (purpose='WAITLIST_PARTICIPATION' AND offer_id IS NULL)
   OR (purpose='STAFF_ASSISTED_OFFER_RESPONSE' AND offer_id IS NOT NULL
       AND evidence_ref IS NOT NULL AND evidence_ref ~ '^[A-Za-z0-9_.:-]{1,80}$')
 )
);
CREATE INDEX consent_latest_idx ON patient_consent_events(patient_id,purpose,occurred_at DESC,consent_event_id DESC);

-- M05 Every exclusive scheduling subject uses the same capacity ledger.
-- PATIENT and DOCTOR are capacity identities, not equipment; one unit per profile.
CREATE TABLE capacity_units (
 unit_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 kind text NOT NULL CHECK(kind IN ('PATIENT','DOCTOR','ROOM','EQUIPMENT')),
 patient_id uuid UNIQUE REFERENCES patients, doctor_id uuid UNIQUE REFERENCES doctors,
 clinic_id uuid REFERENCES clinics, resource_type text, label text,
 active boolean NOT NULL DEFAULT true,
 CHECK((kind='PATIENT' AND patient_id IS NOT NULL AND doctor_id IS NULL AND clinic_id IS NULL AND resource_type IS NULL)
    OR (kind='DOCTOR' AND doctor_id IS NOT NULL AND patient_id IS NULL AND clinic_id IS NULL AND resource_type IS NULL)
    OR (kind IN ('ROOM','EQUIPMENT') AND patient_id IS NULL AND doctor_id IS NULL AND clinic_id IS NOT NULL AND resource_type IS NOT NULL))
);
CREATE TABLE service_resource_requirements (
 service_id uuid NOT NULL REFERENCES consultation_services,
 resource_kind text NOT NULL CHECK(resource_kind IN ('ROOM','EQUIPMENT')),
 resource_type text NOT NULL, quantity integer NOT NULL CHECK(quantity>0),
 buffer_before_minutes integer NOT NULL DEFAULT 0 CHECK(buffer_before_minutes>=0),
 buffer_after_minutes integer NOT NULL DEFAULT 0 CHECK(buffer_after_minutes>=0),
 PRIMARY KEY(service_id,resource_kind,resource_type)
);
CREATE TABLE availability_rules (
 rule_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), unit_id uuid NOT NULL REFERENCES capacity_units,
 clinic_id uuid REFERENCES clinics, weekday smallint NOT NULL CHECK(weekday BETWEEN 1 AND 7),
 local_start time NOT NULL, local_end time NOT NULL, valid_from date NOT NULL, valid_to date,
 active boolean NOT NULL DEFAULT true,
 CHECK(local_end>local_start), CHECK(valid_to IS NULL OR valid_to>=valid_from)
);
CREATE TABLE availability_exceptions (
 exception_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), unit_id uuid NOT NULL REFERENCES capacity_units,
 starts_at timestamptz NOT NULL, ends_at timestamptz NOT NULL, reason_code text NOT NULL,
 state text NOT NULL CHECK(state IN ('REQUESTED','APPROVED','REJECTED','WITHDRAWN')),
 requested_by uuid REFERENCES accounts, decided_by uuid REFERENCES accounts,
 decision_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(),
 CHECK(ends_at>starts_at), CHECK(state NOT IN ('APPROVED','REJECTED') OR (decided_by IS NOT NULL AND decision_at IS NOT NULL))
);
CREATE INDEX approved_unavailable_gist ON availability_exceptions USING gist(unit_id,tstzrange(starts_at,ends_at,'[)')) WHERE state='APPROVED';

-- M07 hospital configuration version snapshots. Validate typed policy fields in domain code.
CREATE TABLE policy_versions (
 policy_version_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), hospital_id uuid NOT NULL REFERENCES hospitals,
 version_no integer NOT NULL CHECK(version_no>0), config jsonb NOT NULL CHECK(jsonb_typeof(config)='object'),
 effective_at timestamptz NOT NULL, created_by uuid NOT NULL REFERENCES accounts,
 created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(hospital_id,version_no), UNIQUE(hospital_id,effective_at)
);

-- M04 Appointment identity and immutable historical relationships.
CREATE TABLE appointments (
 appointment_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 patient_id uuid NOT NULL REFERENCES patients, service_id uuid NOT NULL REFERENCES consultation_services,
 doctor_id uuid NOT NULL REFERENCES doctors, policy_version_id uuid NOT NULL REFERENCES policy_versions,
 starts_at timestamptz NOT NULL, ends_at timestamptz NOT NULL,
 status text NOT NULL CHECK(status IN ('BOOKED','CHECKED_IN','IN_CONSULTATION','COMPLETED','CANCELLED','RESCHEDULED','NO_SHOW')),
 attendance_confirmation text NOT NULL DEFAULT 'UNCONFIRMED' CHECK(attendance_confirmation IN ('UNCONFIRMED','CONFIRMED')),
 review_required boolean NOT NULL DEFAULT false, review_reason_code text,
 replaces_appointment_id uuid UNIQUE, booked_by_account_id uuid NOT NULL REFERENCES accounts,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(ends_at>starts_at), CHECK(replaces_appointment_id IS NULL OR replaces_appointment_id<>appointment_id),
 UNIQUE(appointment_id,patient_id), UNIQUE(appointment_id,patient_id,service_id),
 FOREIGN KEY(doctor_id,service_id) REFERENCES doctor_services,
 FOREIGN KEY(replaces_appointment_id,patient_id) REFERENCES appointments(appointment_id,patient_id)
);
CREATE INDEX appt_patient_time_idx ON appointments(patient_id,starts_at DESC);
CREATE INDEX appt_doctor_time_idx ON appointments(doctor_id,starts_at);
CREATE INDEX appt_service_status_time_idx ON appointments(service_id,status,starts_at);

CREATE TABLE appointment_state_events (
 state_event_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), appointment_id uuid NOT NULL REFERENCES appointments,
 from_state text, to_state text NOT NULL, reason_code text, actor_account_id uuid REFERENCES accounts,
 occurred_at timestamptz NOT NULL DEFAULT clock_timestamp(), correlation_id uuid NOT NULL
);
CREATE TABLE appointment_reviews (
 review_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), appointment_id uuid NOT NULL REFERENCES appointments,
 exception_id uuid REFERENCES availability_exceptions, reason_code text NOT NULL,
 opened_at timestamptz NOT NULL DEFAULT now(), resolved_at timestamptz, resolved_by uuid REFERENCES accounts,
 resolution_code text, CHECK(resolved_at IS NULL OR resolved_by IS NOT NULL)
);
CREATE UNIQUE INDEX one_review_per_exception ON appointment_reviews(appointment_id,exception_id) WHERE exception_id IS NOT NULL;

-- M06 Waitlist. Request identity is patient + service + optional original booking.
CREATE TABLE waitlist_entries (
 entry_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), patient_id uuid NOT NULL REFERENCES patients,
 service_id uuid NOT NULL REFERENCES consultation_services, consent_event_id uuid NOT NULL,
 original_appointment_id uuid, required_doctor_id uuid REFERENCES doctors, preferred_doctor_id uuid REFERENCES doctors,
 allow_alternative_doctor boolean NOT NULL DEFAULT false,
 acceptable_from timestamptz NOT NULL, acceptable_until timestamptz NOT NULL,
 min_notice_minutes integer NOT NULL CHECK(min_notice_minutes>=0),
 registered_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 status text NOT NULL CHECK(status IN ('REGISTERED','ACTIVE','PAUSED','FULFILLED','WITHDRAWN','EXPIRED')),
 CHECK(acceptable_until>acceptable_from),
 CHECK(required_doctor_id IS NULL OR NOT allow_alternative_doctor),
 UNIQUE(entry_id,patient_id),
 FOREIGN KEY(consent_event_id,patient_id) REFERENCES patient_consent_events(consent_event_id,patient_id),
 FOREIGN KEY(original_appointment_id,patient_id,service_id) REFERENCES appointments(appointment_id,patient_id,service_id)
);
CREATE UNIQUE INDEX waitlist_request_active_uq ON waitlist_entries(patient_id,service_id,original_appointment_id) NULLS NOT DISTINCT
 WHERE status IN ('REGISTERED','ACTIVE','PAUSED');
CREATE INDEX waitlist_eligibility_idx ON waitlist_entries(service_id,status,registered_at,entry_id);
CREATE TABLE waitlist_time_windows (
 window_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), entry_id uuid NOT NULL REFERENCES waitlist_entries,
 kind text NOT NULL CHECK(kind IN ('ACCEPTABLE','PREFERRED')),
 starts_at timestamptz NOT NULL, ends_at timestamptz NOT NULL, CHECK(ends_at>starts_at)
);

-- M08 Release events, recovery opportunity and offered allocation.
CREATE TABLE release_events (
 release_event_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 appointment_id uuid NOT NULL UNIQUE REFERENCES appointments,
 reason_code text NOT NULL, released_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 original_starts_at timestamptz NOT NULL, original_ends_at timestamptz NOT NULL,
 eligible_at_release boolean NOT NULL, eligibility_reason_code text NOT NULL,
 CHECK(original_ends_at>original_starts_at), correlation_id uuid NOT NULL
);
CREATE TABLE released_capacity (
 release_event_id uuid NOT NULL REFERENCES release_events, unit_id uuid NOT NULL REFERENCES capacity_units,
 starts_at timestamptz NOT NULL, ends_at timestamptz NOT NULL, CHECK(ends_at>starts_at),
 PRIMARY KEY(release_event_id,unit_id)
);
CREATE TABLE recovery_opportunities (
 opportunity_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), release_event_id uuid NOT NULL UNIQUE REFERENCES release_events,
 parent_opportunity_id uuid REFERENCES recovery_opportunities, policy_version_id uuid NOT NULL REFERENCES policy_versions,
 status text NOT NULL CHECK(status IN ('OPEN','OFFER_ACTIVE','CLOSED')),
 outcome text CHECK(outcome IN ('WAITLIST_RECOVERED','ORDINARY_REFILL','EXHAUSTED','INVALID_CAPACITY','INSUFFICIENT_NOTICE','AUTHORIZED_MANUAL_REVIEW')),
 opened_at timestamptz NOT NULL DEFAULT now(), closed_at timestamptz, filled_at timestamptz,
 filled_appointment_id uuid REFERENCES appointments,
 CHECK(parent_opportunity_id IS NULL OR parent_opportunity_id<>opportunity_id),
 CHECK((status='CLOSED' AND outcome IS NOT NULL AND closed_at IS NOT NULL) OR
       (status<>'CLOSED' AND outcome IS NULL AND closed_at IS NULL)),
 CHECK(CASE WHEN outcome IN ('WAITLIST_RECOVERED','ORDINARY_REFILL') THEN filled_appointment_id IS NOT NULL AND filled_at IS NOT NULL
       ELSE filled_appointment_id IS NULL AND filled_at IS NULL END)
);
CREATE INDEX opportunities_open_idx ON recovery_opportunities(opened_at) WHERE status<>'CLOSED';

-- M07 Explainable matching snapshots; numeric components not localized.
CREATE TABLE matching_runs (
 matching_run_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), opportunity_id uuid NOT NULL REFERENCES recovery_opportunities,
 policy_version_id uuid NOT NULL REFERENCES policy_versions,
 strategy text NOT NULL CHECK(strategy IN ('FIFO','FAIR')), strategy_version text NOT NULL,
 decided_at timestamptz NOT NULL, UNIQUE(matching_run_id,opportunity_id)
);
CREATE TABLE matching_decisions (
 matching_run_id uuid NOT NULL REFERENCES matching_runs, entry_id uuid NOT NULL REFERENCES waitlist_entries,
 eligible boolean NOT NULL, reason_codes jsonb NOT NULL, priority_band integer CHECK(priority_band>=0),
 waiting_score numeric CHECK(waiting_score BETWEEN 0 AND 100),
 preference_score numeric CHECK(preference_score BETWEEN 0 AND 100),
 total_score numeric CHECK(total_score BETWEEN 0 AND 100), rank_no integer CHECK(rank_no>0),
 PRIMARY KEY(matching_run_id,entry_id),
 CHECK((eligible AND priority_band IS NOT NULL AND total_score IS NOT NULL AND rank_no IS NOT NULL) OR
       (NOT eligible AND rank_no IS NULL))
);
CREATE UNIQUE INDEX matching_rank_uq ON matching_decisions(matching_run_id,rank_no) WHERE eligible;
CREATE TABLE offers (
 offer_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), opportunity_id uuid NOT NULL REFERENCES recovery_opportunities,
 matching_run_id uuid NOT NULL, entry_id uuid NOT NULL, patient_id uuid NOT NULL,
 doctor_id uuid NOT NULL REFERENCES doctors, service_id uuid NOT NULL REFERENCES consultation_services,
 starts_at timestamptz NOT NULL, ends_at timestamptz NOT NULL,
 created_at timestamptz NOT NULL, expires_at timestamptz NOT NULL,
 status text NOT NULL CHECK(status IN ('ACTIVE','ACCEPTED','DECLINED','EXPIRED','REVOKED')),
 resolved_at timestamptz, accepted_appointment_id uuid UNIQUE,
 response_actor_id uuid REFERENCES accounts, response_consent_event_id uuid,
 CONSTRAINT offer_patient_identity_uq UNIQUE(offer_id,patient_id),
 FOREIGN KEY(entry_id,patient_id) REFERENCES waitlist_entries(entry_id,patient_id),
 FOREIGN KEY(matching_run_id,opportunity_id) REFERENCES matching_runs(matching_run_id,opportunity_id),
 FOREIGN KEY(matching_run_id,entry_id) REFERENCES matching_decisions(matching_run_id,entry_id),
 FOREIGN KEY(doctor_id,service_id) REFERENCES doctor_services,
 FOREIGN KEY(accepted_appointment_id,patient_id,service_id) REFERENCES appointments(appointment_id,patient_id,service_id),
 CONSTRAINT offer_response_consent_binding_fk FOREIGN KEY(response_consent_event_id,offer_id,patient_id)
   REFERENCES patient_consent_events(consent_event_id,offer_id,patient_id),
 CHECK(response_consent_event_id IS NULL OR (status IN ('ACCEPTED','DECLINED') AND response_actor_id IS NOT NULL)),
 CHECK(ends_at>starts_at), CHECK(expires_at>created_at AND expires_at<=starts_at),
 CHECK((status='ACTIVE' AND resolved_at IS NULL) OR (status<>'ACTIVE' AND resolved_at IS NOT NULL)),
 CHECK(resolved_at IS NULL OR resolved_at>=created_at),
 CHECK((status='ACCEPTED' AND accepted_appointment_id IS NOT NULL AND resolved_at<expires_at) OR
       (status<>'ACCEPTED' AND accepted_appointment_id IS NULL))
);
CREATE UNIQUE INDEX one_active_offer_patient ON offers(patient_id) WHERE status='ACTIVE';
CREATE UNIQUE INDEX one_active_offer_opportunity ON offers(opportunity_id) WHERE status='ACTIVE';
CREATE UNIQUE INDEX one_nonrevoked_offer_patient_event ON offers(opportunity_id,patient_id) WHERE status IN ('ACTIVE','ACCEPTED','DECLINED','EXPIRED');
CREATE INDEX offer_expiry_idx ON offers(expires_at) WHERE status='ACTIVE';
-- Table offers now exists. A staff consent row can only reference its intended patient and offer.
ALTER TABLE patient_consent_events ADD CONSTRAINT consent_offer_patient_fk
 FOREIGN KEY(offer_id,patient_id) REFERENCES offers(offer_id,patient_id);
CREATE INDEX consent_offer_latest_idx ON patient_consent_events(patient_id,offer_id,consent_order DESC)
 WHERE purpose='STAFF_ASSISTED_OFFER_RESPONSE';
-- Grant/withdrawal and response must lock the patient capacity unit, enforce active offer, current session,
-- actor scope, selected current grant event by consent_order, authoritative post-lock time and deadline. Never order by untrusted or regressed wall clock.
-- Do not infer or backfill missing historic consent; fresh synthetic seed or reviewed reset only.
-- Capability grant/revoke is audited offline operator workflow; role change clears capability and revokes sessions.

-- Unified resource ledger: a held or booked unit cannot overlap ANY held/booked allocation.
CREATE TABLE reservations (
 reservation_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), unit_id uuid NOT NULL REFERENCES capacity_units,
 appointment_id uuid REFERENCES appointments, offer_id uuid REFERENCES offers,
 starts_at timestamptz NOT NULL, ends_at timestamptz NOT NULL,
 status text NOT NULL CHECK(status IN ('HELD','BOOKED','RELEASED','CONSUMED')),
 created_at timestamptz NOT NULL DEFAULT now(), finalized_at timestamptz,
 CHECK(ends_at>starts_at),
 CHECK((appointment_id IS NOT NULL) <> (offer_id IS NOT NULL)),
 CHECK(status<>'HELD' OR offer_id IS NOT NULL),
 CHECK(status NOT IN ('BOOKED','CONSUMED') OR appointment_id IS NOT NULL),
 CONSTRAINT no_capacity_overlap EXCLUDE USING gist
 (unit_id WITH =, tstzrange(starts_at,ends_at,'[)') WITH &&)
 WHERE (status IN ('HELD','BOOKED'))
);
CREATE UNIQUE INDEX reservation_active_appt_unit ON reservations(appointment_id,unit_id) WHERE appointment_id IS NOT NULL AND status='BOOKED';
CREATE UNIQUE INDEX reservation_active_offer_unit ON reservations(offer_id,unit_id) WHERE offer_id IS NOT NULL AND status='HELD';
CREATE INDEX reservations_appt_idx ON reservations(appointment_id);
CREATE INDEX reservations_offer_idx ON reservations(offer_id);

-- Transactional outbox and inbox/idempotency. pg-boss owns its own transport schema.
CREATE TABLE outbox_events (
 event_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 event_type text NOT NULL, logical_key text NOT NULL UNIQUE, aggregate_id uuid NOT NULL,
 payload jsonb NOT NULL, correlation_id uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 published_at timestamptz, next_attempt_at timestamptz NOT NULL DEFAULT now(),
 attempt_count integer NOT NULL DEFAULT 0 CHECK(attempt_count>=0)
);
CREATE INDEX outbox_pending_idx ON outbox_events(next_attempt_at,created_at) WHERE published_at IS NULL;
CREATE TABLE consumer_receipts (
 consumer_name text NOT NULL, event_id uuid NOT NULL REFERENCES outbox_events,
 processed_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(consumer_name,event_id)
);
CREATE TABLE idempotency_keys (
 account_id uuid NOT NULL REFERENCES accounts, operation_code text NOT NULL, request_key text NOT NULL,
 request_hash text NOT NULL, response_code integer, result_entity_id uuid,
 created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL,
 PRIMARY KEY(account_id,operation_code,request_key), CHECK(expires_at>created_at)
);

-- M09 Reliable notifications. Capture locale and rendered content once.
CREATE TABLE notifications (
 notification_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), event_id uuid NOT NULL REFERENCES outbox_events,
 patient_id uuid REFERENCES patients, account_id uuid REFERENCES accounts,
 recipient_key text GENERATED ALWAYS AS
 (CASE WHEN patient_id IS NOT NULL THEN 'P:'||patient_id::text ELSE 'A:'||account_id::text END) STORED,
 channel text NOT NULL CHECK(channel IN ('IN_APP','EMAIL')),
 template_key text NOT NULL, template_version text NOT NULL,
 resolved_locale text NOT NULL CHECK(resolved_locale IN ('en','ta')),
 subject text NOT NULL, body text NOT NULL, delivery_address text,
 status text NOT NULL CHECK(status IN ('PENDING','SENT','FAILED','SUPPRESSED')),
 created_at timestamptz NOT NULL DEFAULT now(), read_at timestamptz,
 CHECK((patient_id IS NOT NULL) <> (account_id IS NOT NULL)),
 CHECK(channel<>'EMAIL' OR delivery_address IS NOT NULL OR status='SUPPRESSED'),
 UNIQUE(event_id,recipient_key,channel,template_key)
);
CREATE INDEX notification_patient_idx ON notifications(patient_id,created_at DESC);
CREATE INDEX notification_account_idx ON notifications(account_id,created_at DESC);
CREATE TABLE notification_attempts (
 attempt_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), notification_id uuid NOT NULL REFERENCES notifications,
 attempt_no integer NOT NULL CHECK(attempt_no>0), attempted_at timestamptz NOT NULL DEFAULT now(),
 result_code text NOT NULL, provider_reference text, next_retry_at timestamptz,
 UNIQUE(notification_id,attempt_no)
);
-- Optional editable templates remain outside the mandatory schema; built-in templates are versioned resources.

-- M12 Audit and localization diagnostics (no patient body/content in diagnostic details).
CREATE TABLE audit_events (
 audit_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), actor_account_id uuid REFERENCES accounts,
 action_code text NOT NULL, entity_type text NOT NULL, entity_id uuid,
 correlation_id uuid NOT NULL, detail jsonb NOT NULL DEFAULT '{}',
 occurred_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX audit_entity_idx ON audit_events(entity_type,entity_id,occurred_at DESC);
CREATE TABLE localization_diagnostics (
 diagnostic_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 translation_key text NOT NULL, requested_locale text, module_code text NOT NULL,
 fallback_locale text NOT NULL DEFAULT 'en' CHECK(fallback_locale='en'),
 result_code text NOT NULL, correlation_id uuid,
 occurred_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX localization_diagnostics_time_idx ON localization_diagnostics(occurred_at DESC);

-- M10 Read model: outcome counts are based on unique committed logical release events.
CREATE VIEW recovery_event_read_model AS
SELECT r.release_event_id,r.appointment_id,r.released_at,r.eligible_at_release,
       o.opportunity_id,o.status,o.outcome,o.closed_at,o.filled_appointment_id,o.filled_at
FROM release_events r LEFT JOIN recovery_opportunities o USING(release_event_id);
