import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';

import { PrismaService } from '../../prisma/prisma.service';

import { HealthController } from './health.controller';

describe('HealthController', () => {
  async function createController(queryRaw: jest.Mock): Promise<HealthController> {
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        { provide: ConfigService, useValue: { get: (): string => '9.9.9' } },
        { provide: PrismaService, useValue: { $queryRaw: queryRaw } },
      ],
    }).compile();

    return moduleRef.get(HealthController);
  }

  it('reports the database as ok when the probe succeeds', async () => {
    const controller = await createController(jest.fn().mockResolvedValue([{ ok: 1 }]));
    const result = await controller.check();

    expect(result.status).toBe('ok');
    expect(result.services.database).toBe('ok');
    expect(result.services.redis).toBe('unconfigured');
    expect(result.services.aiService).toBe('unconfigured');
    expect(result.version).toBe('9.9.9');
  });

  it('reports degraded when the database probe fails', async () => {
    const controller = await createController(
      jest.fn().mockRejectedValue(new Error('connect ECONNREFUSED 127.0.0.1:5432'))
    );
    const result = await controller.check();

    expect(result.status).toBe('degraded');
    expect(result.services.database).toBe('down');
    expect(JSON.stringify(result)).not.toContain('ECONNREFUSED');
  });
});
