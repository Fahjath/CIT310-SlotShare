-- Versioned from the approved design reference; transaction owned by the migration runner.
-- Run separately in an empty, dedicated SIMULATION database with separate credentials.
-- No foreign keys to the operational database; no live notifications; synthetic input only.
CREATE SCHEMA slotshare_sim;
SET LOCAL search_path TO slotshare_sim, public;
CREATE TABLE scenarios (
 scenario_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL,
 seed bigint NOT NULL, generator_version text NOT NULL,
 configuration jsonb NOT NULL, input_digest text NOT NULL,
 synthetic_input jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 CHECK(jsonb_typeof(configuration)='object')
);
CREATE TABLE experiments (
 experiment_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), scenario_id uuid NOT NULL REFERENCES scenarios,
 policy_snapshot jsonb NOT NULL, policy_digest text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 evaluation_operator_ref text NOT NULL
);
CREATE TABLE experiment_runs (
 run_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), experiment_id uuid NOT NULL REFERENCES experiments,
 strategy text NOT NULL CHECK(strategy IN ('FIFO','FAIR')), strategy_version text NOT NULL,
 repetition_no integer NOT NULL CHECK(repetition_no>=1),
 simulated_seed bigint NOT NULL, status text NOT NULL CHECK(status IN ('PENDING','RUNNING','COMPLETED','FAILED')),
 started_at timestamptz, finished_at timestamptz, error_code text, result_digest text,
 UNIQUE(experiment_id,strategy,strategy_version,repetition_no)
);
CREATE TABLE simulation_events (
 run_id uuid NOT NULL REFERENCES experiment_runs, event_no bigint NOT NULL CHECK(event_no>=1),
 simulated_at timestamptz NOT NULL, event_type text NOT NULL, canonical_payload jsonb NOT NULL,
 PRIMARY KEY(run_id,event_no)
);
CREATE TABLE experiment_metrics (
 run_id uuid NOT NULL REFERENCES experiment_runs, metric_key text NOT NULL,
 metric_value numeric, sample_count bigint CHECK(sample_count>=0),
 unit_code text NOT NULL, definition_version text NOT NULL,
 PRIMARY KEY(run_id,metric_key)
);
