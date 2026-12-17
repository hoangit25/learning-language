import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

/**
 * Single Prisma client for the API process (DEC-007).
 *
 * `onModuleInit` warms the connection pool: the first Prisma query starts a query engine,
 * which can take a couple of seconds and would otherwise make the first `/health` probe
 * look like an outage. A failure here never blocks start-up - `/health` reports it.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit(): Promise<void> {
    try {
      await this.$connect();
    } catch {
      // Deliberately generic: connection strings must never reach the logs.
      this.logger.warn('Database is not reachable at start-up; /health will report it.');
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
