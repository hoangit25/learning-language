import { Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module';

import { FrameworksController, LanguageFrameworksController } from './frameworks.controller';
import { FrameworksRepository } from './frameworks.repository';
import { FrameworksService } from './frameworks.service';

@Module({
  imports: [PrismaModule],
  controllers: [LanguageFrameworksController, FrameworksController],
  providers: [FrameworksRepository, FrameworksService],
})
export class FrameworksModule {}
