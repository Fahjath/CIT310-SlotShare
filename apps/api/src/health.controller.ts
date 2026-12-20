import { Controller, Get, Header } from '@nestjs/common';
import type { Health } from '@slotshare/contracts';
@Controller('health')
export class HealthController {
  @Get('live')
  @Header('Cache-Control', 'no-store')
  live(): Health { return { status: 'OK' }; }
}
