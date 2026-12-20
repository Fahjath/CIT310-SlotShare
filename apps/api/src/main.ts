import { parseApiConfig } from '@slotshare/config';
import { createApp } from './bootstrap';
async function main() {
  const cfg = parseApiConfig(process.env);
  const app = await createApp();
  await app.listen(cfg.port, cfg.host);
  console.info('SlotShare development API listening locally on port ' + cfg.port);
}
void main().catch(() => { console.error('API startup failed; check local configuration.'); process.exitCode = 1; });
