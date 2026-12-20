REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON SCHEMA slotshare_sim FROM PUBLIC;
GRANT USAGE ON SCHEMA slotshare_sim TO slotshare_sim_app;
GRANT SELECT, INSERT ON ALL TABLES IN SCHEMA slotshare_sim TO slotshare_sim_app;
GRANT UPDATE(status,started_at,finished_at,error_code,result_digest) ON slotshare_sim.experiment_runs TO slotshare_sim_app;
