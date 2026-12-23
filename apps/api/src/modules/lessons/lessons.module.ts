import { Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module';
import { AuthorizationModule } from '../authorization/authorization.module';

import { LessonsController } from './lessons.controller';
import { LessonsRepository } from './lessons.repository';
import { LessonsService } from './lessons.service';

@Module({
  imports: [PrismaModule, AuthorizationModule],
  controllers: [LessonsController],
  providers: [LessonsRepository, LessonsService],
})
export class LessonsModule {}
