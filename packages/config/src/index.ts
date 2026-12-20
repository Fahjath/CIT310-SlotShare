export type Environment = Readonly<Record<string, string | undefined>>;
export function parseApiConfig(env: Environment) {
  const value = env.API_PORT ?? '3000';
  if (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 65535) throw new Error('Invalid API_PORT');
  return { port: Number(value), host: '127.0.0.1' as const };
}
export type DatabaseEndpoint = Readonly<{ url: string; user: string; database: string; host: string; port: string }>;
function parseDatabaseEndpoint(env: Environment, name: 'OP_DATABASE_URL' | 'SIM_DATABASE_URL', expectedDatabase: string, expectedUser: string): DatabaseEndpoint {
  const value = env[name];
  if (!value) throw new Error('Missing required ' + name);
  let parsed: URL;
  try { parsed = new URL(value); } catch { throw new Error('Invalid ' + name); }
  if (!['postgres:', 'postgresql:'].includes(parsed.protocol) ||
      !parsed.hostname || !parsed.password || decodeURIComponent(parsed.username) !== expectedUser ||
      decodeURIComponent(parsed.pathname.slice(1)) !== expectedDatabase ||
      !parsed.port || parsed.search || parsed.hash) throw new Error('Invalid local endpoint for ' + name);
  // Development-only: do not connect to remote clinic or external databases.
  if (!['localhost','127.0.0.1','[::1]'].includes(parsed.hostname)) throw new Error('Only local synthetic DB allowed');
  return {url:value,user:expectedUser,database:expectedDatabase,host:parsed.hostname,port:parsed.port};
}
export function parseDatabaseConfig(env: Environment) {
  const operational = parseDatabaseEndpoint(env,'OP_DATABASE_URL','slotshare_operational','slotshare_op_app');
  const simulation = parseDatabaseEndpoint(env,'SIM_DATABASE_URL','slotshare_simulation','slotshare_sim_app');
  if (operational.port === simulation.port) throw new Error('Operational and simulation PostgreSQL instances must use distinct local ports');
  if (new URL(operational.url).password === new URL(simulation.url).password) throw new Error('Database passwords must differ');
  return { operational, simulation };
}
