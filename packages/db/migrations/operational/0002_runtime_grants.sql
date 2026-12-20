REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON SCHEMA slotshare FROM PUBLIC;
GRANT USAGE ON SCHEMA slotshare TO slotshare_op_app;
GRANT SELECT ON ALL TABLES IN SCHEMA slotshare TO slotshare_op_app;
GRANT INSERT ON ALL TABLES IN SCHEMA slotshare TO slotshare_op_app;
REVOKE INSERT ON slotshare.recovery_event_read_model FROM slotshare_op_app;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA slotshare TO slotshare_op_app;
-- No blanket UPDATE or DELETE: anchors, immutable historical evidence and snapshots
-- cannot be edited by the runtime role. Authorization and transitions remain service rules.
REVOKE INSERT ON slotshare.accounts FROM slotshare_op_app;
GRANT INSERT(account_id,email,password_hash,role,staff_locale,active,created_at) ON slotshare.accounts TO slotshare_op_app;
GRANT UPDATE(email,password_hash,role,staff_locale,active) ON slotshare.accounts TO slotshare_op_app;
GRANT UPDATE(revoked_at) ON slotshare.sessions TO slotshare_op_app;
GRANT UPDATE(consumed_at) ON slotshare.password_reset_tokens TO slotshare_op_app;
GRANT UPDATE(name_en,name_ta,timezone_name,active) ON slotshare.hospitals TO slotshare_op_app;
GRANT UPDATE(code,name_en,name_ta,active) ON slotshare.clinics,slotshare.specialties TO slotshare_op_app;
GRANT UPDATE(code,name_en,name_ta,duration_minutes,minimum_notice_minutes,eligibility_config,active) ON slotshare.consultation_services TO slotshare_op_app;
GRANT UPDATE(account_id,display_name,active) ON slotshare.doctors TO slotshare_op_app;
GRANT UPDATE(active) ON slotshare.doctor_services TO slotshare_op_app;
GRANT UPDATE(display_name,contact_email,contact_phone,effective_locale,email_enabled,in_app_enabled,active,account_id) ON slotshare.patients TO slotshare_op_app;
GRANT UPDATE(active,label) ON slotshare.capacity_units TO slotshare_op_app;
GRANT UPDATE(quantity,buffer_before_minutes,buffer_after_minutes) ON slotshare.service_resource_requirements TO slotshare_op_app;
GRANT UPDATE(weekday,local_start,local_end,valid_from,valid_to,active) ON slotshare.availability_rules TO slotshare_op_app;
GRANT UPDATE(state,decided_by,decision_at) ON slotshare.availability_exceptions TO slotshare_op_app;
GRANT UPDATE(status,attendance_confirmation,review_required,review_reason_code,updated_at) ON slotshare.appointments TO slotshare_op_app;
GRANT UPDATE(resolved_at,resolved_by,resolution_code) ON slotshare.appointment_reviews TO slotshare_op_app;
GRANT UPDATE(consent_event_id,required_doctor_id,preferred_doctor_id,allow_alternative_doctor,acceptable_from,acceptable_until,min_notice_minutes,status) ON slotshare.waitlist_entries TO slotshare_op_app;
GRANT UPDATE(kind,starts_at,ends_at) ON slotshare.waitlist_time_windows TO slotshare_op_app;
GRANT UPDATE(status,outcome,closed_at,filled_at,filled_appointment_id) ON slotshare.recovery_opportunities TO slotshare_op_app;
GRANT UPDATE(status,resolved_at,accepted_appointment_id,response_actor_id,response_consent_event_id) ON slotshare.offers TO slotshare_op_app;
GRANT UPDATE(appointment_id,offer_id,status,finalized_at) ON slotshare.reservations TO slotshare_op_app;
GRANT UPDATE(published_at,next_attempt_at,attempt_count) ON slotshare.outbox_events TO slotshare_op_app;
GRANT UPDATE(response_code,result_entity_id) ON slotshare.idempotency_keys TO slotshare_op_app;
GRANT UPDATE(status,read_at) ON slotshare.notifications TO slotshare_op_app;
GRANT DELETE ON slotshare.sessions, slotshare.password_reset_tokens, slotshare.idempotency_keys,
 slotshare.waitlist_time_windows, slotshare.service_resource_requirements TO slotshare_op_app;
-- evaluation_allowed may only be set or cleared by the audited offline operator workflow.
