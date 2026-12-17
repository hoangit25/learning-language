import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { SkipEnvelope } from '../../common/http/skip-envelope.decorator';
import { PrismaService } from '../../prisma/prisma.service';

export type ServiceState = 'ok' | 'degraded' | 'down' | 'unconfigured';

export interface HealthCheckResult {
  status: 'ok' | 'degraded' | 'down';
  timestamp: string;
  version: string;
  services: {
    database: ServiceState;
    redis: ServiceState;
    aiService: ServiceState;
  };
}

/**
 * A probe must never hang a health request; an unresponsive dependency counts as down.
 * 5s covers a cold Prisma engine start without masking a real outage.
 */
const DATABASE_PROBE_TIMEOUT_MS = 5000;

/**
 * Operational health endpoint. Served outside `/api/v1` and outside the API envelope,
 * because probes (and docs/18 routing) expect the documented health payload.
 *
 * The database probe was wired in P2-01. Redis (P7) and the AI adapter (P5) remain
 * `unconfigured` until their clients exist; `degraded` is reported only when a wired
 * dependency is actually down.
 */
@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService
  ) {}

  @Get()
  @SkipEnvelope()
  @ApiOperation({ summary: 'Liveness and dependency status' })
  async check(): Promise<HealthCheckResult> {
    const database = await this.probeDatabase();
    const services: HealthCheckResult['services'] = {
      database,
      redis: 'unconfigured',
      aiService: 'unconfigured',
    };

    return {
      status: database === 'down' ? 'degraded' : 'ok',
      timestamp: new Date().toISOString(),
      version: this.config.get<string>('APP_VERSION') ?? '0.0.0',
      services,
    };
  }

  private async probeDatabase(): Promise<ServiceState> {
    let timer: ReturnType<typeof setTimeout> | undefined;

    try {
      await Promise.race([
        this.prisma.$queryRaw`SELECT 1`,
        new Promise<never>((_resolve, reject) => {
          timer = setTimeout(
            () => reject(new Error('Database probe timed out')),
            DATABASE_PROBE_TIMEOUT_MS
          );
        }),
      ]);

      return 'ok';
    } catch {
      return 'down';
    } finally {
      if (timer) {
        clearTimeout(timer);
      }
    }
  }
}
