// Generated from migrated PostgreSQL 18 catalog. SQL migrations own constraints, indexes and grants.
// Do not use ORM push or database generation from these mappings.
import { sql } from "drizzle-orm";
import { bigint, integer, jsonb, numeric, pgSchema, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
const schema = pgSchema("slotshare_sim");

export const experimentMetrics = schema.table("experiment_metrics", {
  runId: uuid("run_id").notNull(),
  metricKey: text("metric_key").notNull(),
  metricValue: numeric("metric_value"),
  sampleCount: bigint("sample_count", { mode: "bigint" }),
  unitCode: text("unit_code").notNull(),
  definitionVersion: text("definition_version").notNull(),
}, t => [primaryKey({ columns: [t.runId, t.metricKey] })]);

export const experimentRuns = schema.table("experiment_runs", {
  runId: uuid("run_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  experimentId: uuid("experiment_id").notNull(),
  strategy: text("strategy").notNull(),
  strategyVersion: text("strategy_version").notNull(),
  repetitionNo: integer("repetition_no").notNull(),
  simulatedSeed: bigint("simulated_seed", { mode: "bigint" }).notNull(),
  status: text("status").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true, mode: "date" }),
  finishedAt: timestamp("finished_at", { withTimezone: true, mode: "date" }),
  errorCode: text("error_code"),
  resultDigest: text("result_digest"),
});

export const experiments = schema.table("experiments", {
  experimentId: uuid("experiment_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  scenarioId: uuid("scenario_id").notNull(),
  policySnapshot: jsonb("policy_snapshot").notNull(),
  policyDigest: text("policy_digest").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).default(sql.raw("now()")).notNull(),
  evaluationOperatorRef: text("evaluation_operator_ref").notNull(),
});

export const scenarios = schema.table("scenarios", {
  scenarioId: uuid("scenario_id").default(sql.raw("gen_random_uuid()")).notNull().primaryKey(),
  name: text("name").notNull(),
  seed: bigint("seed", { mode: "bigint" }).notNull(),
  generatorVersion: text("generator_version").notNull(),
  configuration: jsonb("configuration").notNull(),
  inputDigest: text("input_digest").notNull(),
  syntheticInput: jsonb("synthetic_input").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).default(sql.raw("now()")).notNull(),
});

export const simulationEvents = schema.table("simulation_events", {
  runId: uuid("run_id").notNull(),
  eventNo: bigint("event_no", { mode: "bigint" }).notNull(),
  simulatedAt: timestamp("simulated_at", { withTimezone: true, mode: "date" }).notNull(),
  eventType: text("event_type").notNull(),
  canonicalPayload: jsonb("canonical_payload").notNull(),
}, t => [primaryKey({ columns: [t.runId, t.eventNo] })]);
